package com.redhope.app.data.remote

import com.redhope.app.data.local.LocalPhase2Store
import com.redhope.app.data.remote.dto.CampDto
import com.redhope.app.data.remote.dto.CampRegistrationDto
import com.redhope.app.data.remote.dto.CampaignDto
import com.redhope.app.data.remote.dto.PaginatedResponseDto
import com.redhope.app.data.remote.dto.RegisterCampRequestDto
import com.redhope.app.domain.model.CommunityCampaign
import com.redhope.app.domain.model.DonationCamp
import com.redhope.app.domain.repository.CommunityRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.serialization.encodeToString
import java.io.IOException
import java.net.URLEncoder

class RemoteCommunityRepository(
    private val apiClient: ApiClient,
    private val localStore: LocalPhase2Store? = null
) : CommunityRepository {

    private val _camps = MutableStateFlow(localStore?.loadCamps().orEmpty())
    override val camps: StateFlow<List<DonationCamp>> = _camps.asStateFlow()

    private val _campaigns = MutableStateFlow(localStore?.loadCampaigns().orEmpty())
    override val campaigns: StateFlow<List<CommunityCampaign>> = _campaigns.asStateFlow()

    override suspend fun refreshCommunity(locationQuery: String): Result<Unit> {
        val query = locationQuery.trim()
        val encodedQuery = if (query.isNotEmpty()) URLEncoder.encode(query, "UTF-8") else ""

        val remoteResult = runCatching {
            val campParams = buildList {
                if (encodedQuery.isNotEmpty()) add("q=$encodedQuery")
                add("limit=50")
            }.joinToString("&")
            val campsRaw = apiClient.get("/api/v1/camps?$campParams")
            val campDtos = apiClient.json.decodeFromString<PaginatedResponseDto<CampDto>>(campsRaw).items

            val registeredCampIds = runCatching {
                val regsRaw = apiClient.get("/api/v1/camps/me/registrations?limit=50")
                apiClient.json.decodeFromString<PaginatedResponseDto<CampRegistrationDto>>(regsRaw).items
                    .filter { !it.status.equals("CANCELLED", ignoreCase = true) }
                    .map { it.campId }
                    .toSet()
            }.getOrDefault(emptySet())

            val existingReminders = _camps.value.associate { it.id to it.reminderEnabled }
            val mappedCamps = campDtos.map { dto ->
                dto.toDomain(
                    isRegistered = dto.id in registeredCampIds,
                    reminderEnabled = existingReminders[dto.id] ?: false
                )
            }

            val campaignParams = buildList {
                if (encodedQuery.isNotEmpty()) add("q=$encodedQuery")
                add("limit=50")
            }.joinToString("&")
            val campaignsRaw = apiClient.get("/api/v1/campaigns?$campaignParams")
            val campaignDtos = apiClient.json.decodeFromString<PaginatedResponseDto<CampaignDto>>(campaignsRaw).items
            val joinedIds = _campaigns.value.filter { it.isJoined }.map { it.id }.toSet()
            val mappedCampaigns = campaignDtos.map { dto ->
                dto.toDomain(isJoined = dto.id in joinedIds)
            }

            mappedCamps to mappedCampaigns
        }

        return remoteResult.fold(
            onSuccess = { (mappedCamps, mappedCampaigns) ->
                _camps.value = mappedCamps
                _campaigns.value = mappedCampaigns
                localStore?.saveCamps(mappedCamps)
                localStore?.saveCampaigns(mappedCampaigns)
                Result.success(Unit)
            },
            onFailure = { error ->
                if (localStore != null && isUnavailable(error)) {
                    val allCamps = localStore.loadCamps()
                    val allCampaigns = localStore.loadCampaigns()
                    _camps.value = if (query.isEmpty()) {
                        allCamps
                    } else {
                        allCamps.filter {
                            it.city.contains(query, ignoreCase = true) ||
                                it.state.contains(query, ignoreCase = true) ||
                                it.title.contains(query, ignoreCase = true)
                        }
                    }
                    _campaigns.value = if (query.isEmpty()) {
                        allCampaigns
                    } else {
                        allCampaigns.filter {
                            it.city.contains(query, ignoreCase = true) ||
                                it.city.equals("All Cities", ignoreCase = true) ||
                                it.title.contains(query, ignoreCase = true)
                        }
                    }
                    Result.success(Unit)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    override suspend fun registerForCamp(campId: String): Result<DonationCamp> {
        val remoteResult = runCatching {
            val body = apiClient.json.encodeToString(RegisterCampRequestDto())
            apiClient.post("/api/v1/camps/$campId/register", body)
        }

        return remoteResult.fold(
            onSuccess = { applyCampRegistration(campId, registered = true) },
            onFailure = { error ->
                if (error is ApiException && error.statusCode == 409) {
                    applyCampRegistration(campId, registered = true)
                } else if (localStore != null && isUnavailable(error)) {
                    applyCampRegistration(campId, registered = true)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    override suspend fun cancelCampRegistration(campId: String): Result<DonationCamp> {
        val remoteResult = runCatching {
            apiClient.patch("/api/v1/camps/$campId/register/cancel")
        }

        return remoteResult.fold(
            onSuccess = { applyCampRegistration(campId, registered = false) },
            onFailure = { error ->
                if (localStore != null && isUnavailable(error)) {
                    applyCampRegistration(campId, registered = false)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    override suspend fun toggleCampReminder(campId: String, enabled: Boolean): Result<DonationCamp> = runCatching {
        val current = _camps.value.firstOrNull { it.id == campId }
            ?: localStore?.loadCamps()?.firstOrNull { it.id == campId }
            ?: throw IllegalArgumentException("Donation camp not found.")

        val updated = current.copy(reminderEnabled = enabled)
        persistCamp(updated)
        updated
    }

    override suspend fun joinCampaign(campaignId: String): Result<CommunityCampaign> {
        val current = _campaigns.value.firstOrNull { it.id == campaignId }
            ?: localStore?.loadCampaigns()?.firstOrNull { it.id == campaignId }
            ?: return Result.failure(IllegalArgumentException("Community campaign not found."))

        if (current.isJoined) {
            return Result.success(current)
        }

        val remoteResult = runCatching {
            apiClient.post("/api/v1/campaigns/$campaignId/join")
        }

        return remoteResult.fold(
            onSuccess = {
                val updated = current.copy(isJoined = true, participantsCount = current.participantsCount + 1)
                persistCampaign(updated)
                Result.success(updated)
            },
            onFailure = { error ->
                if (error is ApiException && error.statusCode == 409) {
                    val updated = current.copy(isJoined = true)
                    persistCampaign(updated)
                    Result.success(updated)
                } else if (localStore != null && isUnavailable(error)) {
                    val updated = current.copy(isJoined = true, participantsCount = current.participantsCount + 1)
                    persistCampaign(updated)
                    Result.success(updated)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    private fun applyCampRegistration(campId: String, registered: Boolean): Result<DonationCamp> = runCatching {
        val current = _camps.value.firstOrNull { it.id == campId }
            ?: localStore?.loadCamps()?.firstOrNull { it.id == campId }
            ?: throw IllegalArgumentException("Donation camp not found.")

        val updated = if (registered) {
            if (current.isRegistered) current
            else current.copy(
                isRegistered = true,
                registeredCount = (current.registeredCount + 1).coerceAtMost(current.capacity)
            )
        } else {
            if (!current.isRegistered) current
            else current.copy(
                isRegistered = false,
                reminderEnabled = false,
                registeredCount = (current.registeredCount - 1).coerceAtLeast(0)
            )
        }
        persistCamp(updated)
        updated
    }

    private fun persistCamp(updated: DonationCamp) {
        _camps.update { items -> items.map { if (it.id == updated.id) updated else it } }
        localStore?.let { store ->
            val all = store.loadCamps().map { if (it.id == updated.id) updated else it }
            store.saveCamps(all)
        }
    }

    private fun persistCampaign(updated: CommunityCampaign) {
        _campaigns.update { items -> items.map { if (it.id == updated.id) updated else it } }
        localStore?.let { store ->
            val all = store.loadCampaigns().map { if (it.id == updated.id) updated else it }
            store.saveCampaigns(all)
        }
    }

    private fun isUnavailable(error: Throwable): Boolean =
        (error is ApiException && error.statusCode in setOf(404, 405, 501)) ||
            error is IOException
}
