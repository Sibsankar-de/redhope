package com.redhope.app.data

import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.repository.NotificationRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.util.UUID

class InMemoryBloodRequestRepository(
    private val notificationRepository: NotificationRepository,
    initialRequests: List<BloodRequest> = SeedData.initialRequests
) : BloodRequestRepository {

    private val _requests = MutableStateFlow(initialRequests)
    override val requests: StateFlow<List<BloodRequest>> = _requests.asStateFlow()

    override suspend fun createRequest(input: CreateBloodRequestInput): Result<BloodRequest> {
        val requestId = "req-${UUID.randomUUID().toString().take(6)}"
        val created = BloodRequest(
            id = requestId,
            patientName = input.patientName.trim(),
            bloodGroup = input.bloodGroup,
            unitsNeeded = input.unitsNeeded,
            hospitalName = input.hospitalName.trim(),
            city = input.city.trim(),
            contactPhone = input.contactPhone.trim(),
            urgency = input.urgency,
            notes = input.notes.trim(),
            status = RequestStatus.SUBMITTED,
            createdAtLabel = "Just now"
        )

        _requests.update { listOf(created) + it }

        notificationRepository.addNotification(
            AppNotification(
                id = "notif-${UUID.randomUUID().toString().take(6)}",
                title = "Emergency Request Submitted",
                message = "${created.bloodGroup.label} (${created.unitsNeeded} units) for ${created.patientName} at ${created.hospitalName}.",
                category = NotificationCategory.REQUEST_UPDATE,
                timestampLabel = "Just now",
                isRead = false,
                relatedRequestId = created.id
            )
        )

        return Result.success(created)
    }

    override suspend fun cancelRequest(requestId: String): Result<BloodRequest> {
        val target = _requests.value.firstOrNull { it.id == requestId }
            ?: return Result.failure(IllegalArgumentException("Request not found."))

        if (target.status == RequestStatus.FULFILLED || target.status == RequestStatus.CANCELLED) {
            return Result.failure(IllegalStateException("Request is already ${target.status.displayName.lowercase()}."))
        }

        val updated = target.copy(status = RequestStatus.CANCELLED)
        replaceRequest(updated)

        notificationRepository.addNotification(
            AppNotification(
                id = "notif-${UUID.randomUUID().toString().take(6)}",
                title = "Request Cancelled",
                message = "Request for ${updated.patientName} (${updated.bloodGroup.label}) was cancelled.",
                category = NotificationCategory.REQUEST_UPDATE,
                timestampLabel = "Just now",
                isRead = false,
                relatedRequestId = updated.id
            )
        )

        return Result.success(updated)
    }

    override suspend fun advanceRequestStatus(requestId: String): Result<BloodRequest> {
        val target = _requests.value.firstOrNull { it.id == requestId }
            ?: return Result.failure(IllegalArgumentException("Request not found."))

        val nextStatus = when (target.status) {
            RequestStatus.SUBMITTED -> RequestStatus.SEARCHING
            RequestStatus.SEARCHING -> RequestStatus.MATCHED
            RequestStatus.MATCHED -> RequestStatus.FULFILLED
            RequestStatus.FULFILLED, RequestStatus.CANCELLED -> target.status
        }

        if (nextStatus == target.status) {
            return Result.success(target)
        }

        val matchedOrg = if (nextStatus == RequestStatus.MATCHED && target.matchedOrganizationName == null) {
            "RedHope Central Blood Bank"
        } else {
            target.matchedOrganizationName
        }

        val updated = target.copy(status = nextStatus, matchedOrganizationName = matchedOrg)
        replaceRequest(updated)

        notificationRepository.addNotification(
            AppNotification(
                id = "notif-${UUID.randomUUID().toString().take(6)}",
                title = "Request ${nextStatus.displayName}: ${updated.bloodGroup.label}",
                message = "Status for ${updated.patientName} updated to ${nextStatus.displayName}.",
                category = NotificationCategory.REQUEST_UPDATE,
                timestampLabel = "Just now",
                isRead = false,
                relatedRequestId = updated.id
            )
        )

        return Result.success(updated)
    }

    private fun replaceRequest(updated: BloodRequest) {
        _requests.update { items ->
            items.map { if (it.id == updated.id) updated else it }
        }
    }
}
