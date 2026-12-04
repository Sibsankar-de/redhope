package com.redhope.app.data.remote

import com.redhope.app.data.local.LocalPhase2Store
import com.redhope.app.data.remote.dto.BloodRequestDto
import com.redhope.app.data.remote.dto.BloodRequestUpdateDto
import com.redhope.app.data.remote.dto.CreateAbuseReportRequestDto
import com.redhope.app.data.remote.dto.CreateBloodRequestDto
import com.redhope.app.data.remote.dto.CreateRequestUpdateDto
import com.redhope.app.data.remote.dto.DonorResponseDto
import com.redhope.app.data.remote.dto.DonorRespondRequestDto
import com.redhope.app.data.remote.dto.PaginatedResponseDto
import com.redhope.app.data.remote.dto.UpdateFulfilmentDto
import com.redhope.app.data.remote.dto.toDomain
import com.redhope.app.data.remote.dto.toResponderOrNull
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.RequestFlagReason
import com.redhope.app.domain.model.RequestProgressUpdate
import com.redhope.app.domain.model.RequestResponder
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.ResponderType
import com.redhope.app.domain.repository.BloodRequestRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.serialization.encodeToString
import java.io.IOException
import java.net.URLEncoder
import java.util.UUID

class RemoteBloodRequestRepository(
    private val apiClient: ApiClient,
    private val localStore: LocalPhase2Store? = null
) : BloodRequestRepository {

    private val _requests = MutableStateFlow<List<BloodRequest>>(emptyList())
    override val requests: StateFlow<List<BloodRequest>> = _requests.asStateFlow()

    private val _nearbyRequests = MutableStateFlow(localStore?.loadNearbyRequests().orEmpty())
    override val nearbyRequests: StateFlow<List<BloodRequest>> = _nearbyRequests.asStateFlow()

    private val _matchedRequests = MutableStateFlow<List<BloodRequest>>(emptyList())
    override val matchedRequests: StateFlow<List<BloodRequest>> = _matchedRequests.asStateFlow()

    override suspend fun refreshMatchedRequests(): Result<Unit> = runCatching {
        try {
            val raw = apiClient.get("/api/v1/requests/donor/matched?limit=50")
            val page = apiClient.json.decodeFromString<PaginatedResponseDto<BloodRequestDto>>(raw)
            _matchedRequests.value = page.items.map { it.toDomain() }
        } catch (error: ApiException) {
            // 404: the user has no donor profile, so nothing can match them.
            if (error.statusCode != 404) throw error
            _matchedRequests.value = emptyList()
        }
    }

    override suspend fun loadRequest(requestId: String): Result<BloodRequest> = runCatching {
        val raw = apiClient.get("/api/v1/requests/$requestId")
        apiClient.json.decodeFromString<BloodRequestDto>(raw).toDomain()
    }

    override suspend fun refreshDonorResponses(requestId: String): Result<Unit> = runCatching {
        val raw = apiClient.get("/api/v1/requests/$requestId/donor-responses")
        val donorResponders = apiClient.json.decodeFromString<List<DonorResponseDto>>(raw)
            .mapNotNull { it.toResponderOrNull() }
        val target = _requests.value.firstOrNull { it.id == requestId } ?: return@runCatching
        updateStoredRequest(
            target.copy(
                responders = target.responders.filter { it.responderType != ResponderType.DONOR } + donorResponders
            )
        )
    }

    override suspend fun refreshRequests(): Result<Unit> = runCatching {
        val raw = apiClient.get("/api/v1/requests/me?limit=50")
        val page = apiClient.json.decodeFromString<PaginatedResponseDto<BloodRequestDto>>(raw)
        val existingById = _requests.value.associateBy { it.id }
        _requests.value = page.items.map { dto ->
            val domain = dto.toDomain()
            val prev = existingById[domain.id]
            if (prev == null) {
                domain
            } else {
                domain.copy(
                    progressUpdates = prev.progressUpdates.ifEmpty { domain.progressUpdates },
                    responders = (domain.responders + prev.responders.filter { it.responderType == ResponderType.DONOR })
                        .distinctBy { it.id },
                    unitsFulfilled = maxOf(domain.unitsFulfilled, prev.unitsFulfilled)
                )
            }
        }
    }

    override suspend fun refreshNearbyRequests(
        bloodGroup: BloodGroup?,
        locationQuery: String
    ): Result<Unit> {
        val remoteResult = runCatching {
            val params = buildList {
                if (bloodGroup != null) add("bloodGroup=${bloodGroup.apiValue}")
                if (locationQuery.isNotBlank()) {
                    add("city=${URLEncoder.encode(locationQuery.trim(), "UTF-8")}")
                }
                add("limit=50")
            }.joinToString("&")
            val raw = apiClient.get("/api/v1/requests/nearby?$params")
            val page = apiClient.json.decodeFromString<PaginatedResponseDto<BloodRequestDto>>(raw)
            page.items.map { it.toDomain() }
        }

        return remoteResult.fold(
            onSuccess = { items ->
                _nearbyRequests.value = items
                localStore?.saveNearbyRequests(items)
                Result.success(Unit)
            },
            onFailure = { error ->
                if (localStore != null && isUnavailable(error)) {
                    val all = localStore.loadNearbyRequests()
                    _nearbyRequests.value = filterRequests(all, bloodGroup, locationQuery)
                    Result.success(Unit)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    override suspend fun createRequest(input: CreateBloodRequestInput): Result<BloodRequest> = runCatching {
        val dto = CreateBloodRequestDto(
            patientName = input.patientName.trim(),
            bloodGroup = input.bloodGroup.apiValue,
            unitsRequired = input.unitsNeeded,
            urgency = input.urgency.apiValue,
            hospitalName = input.hospitalName.trim().ifBlank { null },
            address = input.address.trim(),
            city = input.city.trim(),
            state = input.state.trim(),
            contactPhone = input.contactPhone.trim(),
            notes = input.notes.trim().ifBlank { null },
            targetOrganizationId = input.targetOrganizationId
        )
        val raw = apiClient.post("/api/v1/requests", apiClient.json.encodeToString(dto))
        val created = apiClient.json.decodeFromString<BloodRequestDto>(raw).toDomain()
        _requests.update { listOf(created) + it }
        created
    }

    override suspend fun cancelRequest(requestId: String): Result<BloodRequest> = runCatching {
        val raw = apiClient.patch("/api/v1/requests/$requestId/cancel")
        val updated = apiClient.json.decodeFromString<BloodRequestDto>(raw).toDomain()
        _requests.update { items ->
            items.map { if (it.id == requestId) updated else it }
        }
        updated
    }

    override suspend fun refreshRequestUpdates(requestId: String): Result<Unit> {
        val remoteResult = runCatching {
            val raw = apiClient.get("/api/v1/requests/$requestId/updates")
            apiClient.json.decodeFromString<List<BloodRequestUpdateDto>>(raw).map { it.toDomain() }
        }
        return remoteResult.fold(
            onSuccess = { updates ->
                val target = findRequest(requestId)
                if (target != null) {
                    updateStoredRequest(target.copy(progressUpdates = updates.reversed()))
                }
                Result.success(Unit)
            },
            onFailure = { error ->
                if (localStore != null && isUnavailable(error)) {
                    Result.success(Unit)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    override suspend fun respondToRequest(
        requestId: String,
        status: DonorResponseStatus,
        unitsCommitted: Int,
        message: String
    ): Result<BloodRequest> {
        val trimmedMessage = message.trim().ifBlank { null }
        val remoteResult = runCatching {
            val body = apiClient.json.encodeToString(
                DonorRespondRequestDto(
                    status = status.apiValue,
                    message = trimmedMessage
                )
            )
            apiClient.post("/api/v1/requests/$requestId/donor-respond", body)
        }

        return remoteResult.fold(
            onSuccess = {
                applyLocalDonorResponse(requestId, status, unitsCommitted, message)
            },
            onFailure = { error ->
                if (localStore != null && isUnavailable(error)) {
                    applyLocalDonorResponse(requestId, status, unitsCommitted, message)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    override suspend fun addProgressUpdate(
        requestId: String,
        title: String,
        description: String,
        newStatus: RequestStatus?
    ): Result<BloodRequest> {
        val remoteResult = runCatching {
            val updateBody = apiClient.json.encodeToString(
                CreateRequestUpdateDto(title = title.trim(), message = description.trim())
            )
            val rawUpdate = apiClient.post("/api/v1/requests/$requestId/updates", updateBody)
            val createdUpdate = apiClient.json.decodeFromString<BloodRequestUpdateDto>(rawUpdate).toDomain()

            val target = findRequest(requestId)
            if (target != null && newStatus != null && newStatus != target.status) {
                val fulfilledUnits = when (newStatus) {
                    RequestStatus.FULFILLED -> target.unitsNeeded
                    RequestStatus.PARTIALLY_FULFILLED -> maxOf(1, target.unitsFulfilled)
                    else -> target.unitsFulfilled
                }
                val fulfilBody = apiClient.json.encodeToString(
                    UpdateFulfilmentDto(unitsFulfilled = fulfilledUnits, note = title.trim())
                )
                runCatching {
                    apiClient.patch("/api/v1/requests/$requestId/fulfilment", fulfilBody)
                }
            }
            createdUpdate
        }

        return remoteResult.fold(
            onSuccess = { createdUpdate ->
                val target = findRequest(requestId)
                    ?: return Result.failure(IllegalArgumentException("Blood request not found."))
                val resolvedStatus = newStatus ?: target.status
                val resolvedFulfilled = if (resolvedStatus == RequestStatus.FULFILLED) {
                    target.unitsNeeded
                } else {
                    target.unitsFulfilled
                }
                val updated = target.copy(
                    status = resolvedStatus,
                    unitsFulfilled = resolvedFulfilled,
                    progressUpdates = listOf(createdUpdate) + target.progressUpdates
                )
                updateStoredRequest(updated)
                Result.success(updated)
            },
            onFailure = { error ->
                if (localStore != null && isUnavailable(error)) {
                    applyLocalProgressUpdate(requestId, title, description, newStatus)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    private fun applyLocalDonorResponse(
        requestId: String,
        status: DonorResponseStatus,
        unitsCommitted: Int,
        message: String
    ): Result<BloodRequest> = runCatching {
        val target = findRequest(requestId)
            ?: throw IllegalArgumentException("Blood request not found.")

        val responder = RequestResponder(
            id = "donor-self",
            responderName = "You (Registered Donor)",
            responderType = ResponderType.DONOR,
            status = status,
            unitsCommitted = if (status == DonorResponseStatus.DECLINED) 0 else unitsCommitted.coerceAtLeast(1),
            message = message.trim().ifBlank { "Donor status: ${status.displayName}" },
            contactPhone = target.contactPhone,
            respondedAtLabel = "Just now"
        )

        val updatedResponders = target.responders.filterNot { it.id == "donor-self" } + responder
        val totalCommitted = updatedResponders
            .filter { it.status != DonorResponseStatus.DECLINED }
            .sumOf { it.unitsCommitted }
            .coerceAtMost(target.unitsNeeded)

        val nextStatus = when {
            target.status == RequestStatus.CANCELLED -> RequestStatus.CANCELLED
            totalCommitted >= target.unitsNeeded && status == DonorResponseStatus.COMPLETED -> RequestStatus.FULFILLED
            totalCommitted > 0 -> RequestStatus.PARTIALLY_FULFILLED
            else -> target.status
        }

        val progressEntry = RequestProgressUpdate(
            id = "upd-${UUID.randomUUID()}",
            title = "Donor ${status.displayName}",
            description = responder.message,
            timestampLabel = "Just now",
            authorName = responder.responderName,
            status = nextStatus
        )

        val updated = target.copy(
            status = nextStatus,
            unitsFulfilled = totalCommitted,
            myDonorResponse = status,
            responders = updatedResponders,
            progressUpdates = listOf(progressEntry) + target.progressUpdates
        )
        updateStoredRequest(updated)
        updated
    }

    private fun applyLocalProgressUpdate(
        requestId: String,
        title: String,
        description: String,
        newStatus: RequestStatus?
    ): Result<BloodRequest> = runCatching {
        val target = findRequest(requestId)
            ?: throw IllegalArgumentException("Blood request not found.")

        val resolvedStatus = newStatus ?: target.status
        val resolvedFulfilled = if (resolvedStatus == RequestStatus.FULFILLED) {
            target.unitsNeeded
        } else {
            target.unitsFulfilled
        }

        val entry = RequestProgressUpdate(
            id = "upd-${UUID.randomUUID()}",
            title = title.trim(),
            description = description.trim(),
            timestampLabel = "Just now",
            authorName = "Coordinator",
            status = resolvedStatus
        )

        val updated = target.copy(
            status = resolvedStatus,
            unitsFulfilled = resolvedFulfilled,
            progressUpdates = listOf(entry) + target.progressUpdates
        )
        updateStoredRequest(updated)
        updated
    }

    override suspend fun flagRequest(
        requestId: String,
        reason: RequestFlagReason,
        details: String
    ): Result<BloodRequest> {
        val target = findRequest(requestId)
            ?: return Result.failure(IllegalArgumentException("Blood request not found."))
        if (target.isFlaggedByMe) {
            return Result.failure(IllegalStateException("You have already reported this request."))
        }
        val cleanDetails = details.trim().ifBlank { "Community report submitted for verification review." }
        val apiReason = when (reason) {
            RequestFlagReason.SUSPICIOUS_DETAILS -> "FAKE_REQUEST"
            RequestFlagReason.DUPLICATE_REQUEST -> "SPAM"
            RequestFlagReason.ALREADY_FULFILLED -> "OTHER"
            RequestFlagReason.INCORRECT_CONTACT -> "INCORRECT_INVENTORY"
        }

        val remoteResult = runCatching {
            val body = apiClient.json.encodeToString(
                CreateAbuseReportRequestDto(
                    targetType = "BLOOD_REQUEST",
                    targetId = requestId,
                    reason = apiReason,
                    details = cleanDetails.padEnd(5, '.')
                )
            )
            apiClient.post("/api/v1/trust/reports", body)
        }

        return remoteResult.fold(
            onSuccess = {
                applyLocalFlag(target, reason, cleanDetails)
            },
            onFailure = { error ->
                if (localStore != null && isUnavailable(error)) {
                    applyLocalFlag(target, reason, cleanDetails)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    private fun applyLocalFlag(
        target: BloodRequest,
        reason: RequestFlagReason,
        cleanDetails: String
    ): Result<BloodRequest> = runCatching {
        val entry = RequestProgressUpdate(
            id = "flag-${UUID.randomUUID()}",
            title = "Flagged for Review (${reason.displayName})",
            description = cleanDetails,
            timestampLabel = "Just now",
            authorName = "Community Trust",
            status = target.status
        )
        val updated = target.copy(
            reportCount = target.reportCount + 1,
            isFlaggedByMe = true,
            progressUpdates = listOf(entry) + target.progressUpdates
        )
        updateStoredRequest(updated)
        updated
    }

    private fun findRequest(requestId: String): BloodRequest? =
        _requests.value.firstOrNull { it.id == requestId }
            ?: _nearbyRequests.value.firstOrNull { it.id == requestId }
            ?: _matchedRequests.value.firstOrNull { it.id == requestId }
            ?: localStore?.loadNearbyRequests()?.firstOrNull { it.id == requestId }

    private fun updateStoredRequest(updated: BloodRequest) {
        _requests.update { items -> items.map { if (it.id == updated.id) updated else it } }
        _nearbyRequests.update { items -> items.map { if (it.id == updated.id) updated else it } }
        _matchedRequests.update { items -> items.map { if (it.id == updated.id) updated else it } }
        if (localStore != null) {
            val all = localStore.loadNearbyRequests()
            if (all.any { it.id == updated.id }) {
                localStore.saveNearbyRequests(all.map { if (it.id == updated.id) updated else it })
            }
        }
    }

    private fun filterRequests(
        items: List<BloodRequest>,
        bloodGroup: BloodGroup?,
        locationQuery: String
    ): List<BloodRequest> {
        val query = locationQuery.trim()
        return items.filter { req ->
            val matchesGroup = bloodGroup == null || req.bloodGroup == bloodGroup
            val matchesLocation = query.isEmpty() ||
                req.city.contains(query, ignoreCase = true) ||
                req.state.contains(query, ignoreCase = true) ||
                req.hospitalName.contains(query, ignoreCase = true)
            matchesGroup && matchesLocation
        }
    }

    private fun isUnavailable(error: Throwable): Boolean =
        (error is ApiException && error.statusCode in setOf(404, 405, 501)) ||
            error is IOException
}
