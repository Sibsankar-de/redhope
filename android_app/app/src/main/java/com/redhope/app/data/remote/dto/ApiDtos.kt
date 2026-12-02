package com.redhope.app.data.remote.dto

import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.AvailabilityLevel
import com.redhope.app.domain.model.BloodAvailability
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.DonorRegistration
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.model.OrganizationType
import com.redhope.app.domain.model.RequestResponder
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.domain.model.ResponderType
import com.redhope.app.domain.model.UserProfile
import kotlinx.serialization.Serializable

@Serializable
data class LoginRequestDto(
    val email: String,
    val password: String
)

@Serializable
data class RegisterRequestDto(
    val email: String,
    val password: String,
    val name: String,
    val phone: String? = null,
    val city: String? = null,
    val state: String? = null,
    val address: String? = null
)

@Serializable
data class UserDto(
    val id: String,
    val email: String,
    val name: String,
    val phone: String? = null,
    val city: String? = null,
    val state: String? = null,
    val address: String? = null,
    val donor: DonorDto? = null
)

@Serializable
data class AuthResponseDto(
    val user: UserDto,
    val accessToken: String
)

@Serializable
data class UpdateProfileRequestDto(
    val name: String? = null,
    val phone: String? = null,
    val city: String? = null,
    val state: String? = null,
    val address: String? = null
)

@Serializable
data class DonorDto(
    val id: String,
    val bloodGroup: String,
    val isAvailable: Boolean = true,
    val lastDonationDate: String? = null,
    val medicalNotes: String? = null
)

@Serializable
data class RegisterDonorRequestDto(
    val bloodGroup: String,
    val isAvailable: Boolean = true,
    val lastDonationDate: String? = null,
    val medicalNotes: String? = null
)

@Serializable
data class UpdateDonorRequestDto(
    val bloodGroup: String? = null,
    val isAvailable: Boolean? = null,
    val lastDonationDate: String? = null,
    val medicalNotes: String? = null
)

@Serializable
data class PaginatedResponseDto<T>(
    val items: List<T>,
    val total: Int = 0,
    val page: Int = 1,
    val limit: Int = 20
)

@Serializable
data class OrganizationSummaryDto(
    val id: String,
    val name: String,
    val type: String,
    val phone: String = "",
    val email: String = "",
    val address: String = "",
    val city: String = "",
    val state: String = "",
    val operatingHours: String? = null,
    val distanceKm: Double? = null
)

@Serializable
data class InventoryItemDto(
    val bloodGroup: String,
    val unitsAvailable: Int,
    val status: String,
    val updatedAt: String? = null
)

@Serializable
data class OrganizationDetailDto(
    val id: String,
    val name: String,
    val type: String,
    val phone: String = "",
    val email: String = "",
    val address: String = "",
    val city: String = "",
    val state: String = "",
    val operatingHours: String? = null,
    val inventories: List<InventoryItemDto> = emptyList()
)

@Serializable
data class BloodSearchItemDto(
    val inventoryId: String,
    val bloodGroup: String,
    val unitsAvailable: Int,
    val status: String,
    val updatedAt: String? = null,
    val distanceKm: Double? = null,
    val organization: OrganizationSummaryDto
)

@Serializable
data class CreateBloodRequestDto(
    val patientName: String,
    val bloodGroup: String,
    val unitsRequired: Int,
    val urgency: String,
    val hospitalName: String? = null,
    val address: String,
    val city: String,
    val state: String,
    val contactPhone: String,
    val notes: String? = null,
    val targetOrganizationId: String? = null
)

@Serializable
data class ResponseOrganizationDto(
    val id: String,
    val name: String
)

@Serializable
data class BloodRequestResponseDto(
    val id: String,
    val status: String,
    val unitsOffered: Int = 0,
    val organization: ResponseOrganizationDto? = null
)

@Serializable
data class BloodRequestDto(
    val id: String,
    val patientName: String,
    val bloodGroup: String,
    val unitsRequired: Int,
    val unitsFulfilled: Int? = null,
    val urgency: String,
    val status: String,
    val hospitalName: String? = null,
    val address: String = "",
    val city: String = "",
    val state: String = "",
    val contactPhone: String = "",
    val notes: String? = null,
    val createdAt: String = "",
    val distanceKm: Double? = null,
    val responses: List<BloodRequestResponseDto> = emptyList()
)

@Serializable
data class NotificationDto(
    val id: String,
    val type: String,
    val title: String,
    val message: String,
    val referenceId: String? = null,
    val isRead: Boolean = false,
    val createdAt: String = ""
)

@Serializable
data class NotificationsResponseDto(
    val items: List<NotificationDto>,
    val total: Int = 0,
    val unreadCount: Int = 0
)

fun DonorDto.toDomain(): DonorRegistration? {
    val group = BloodGroup.fromApiValue(bloodGroup) ?: return null
    return DonorRegistration(
        isRegistered = true,
        bloodGroup = group,
        isAvailable = isAvailable,
        lastDonationDate = lastDonationDate?.take(10).orEmpty(),
        medicalNotes = medicalNotes.orEmpty()
    )
}

fun UserDto.toDomain(donorOverride: DonorRegistration? = null): UserProfile = UserProfile(
    id = id,
    fullName = name,
    email = email,
    phone = phone.orEmpty(),
    city = city.orEmpty(),
    state = state.orEmpty(),
    address = address.orEmpty(),
    donorRegistration = donorOverride ?: donor?.toDomain()
)

fun OrganizationSummaryDto.toDomain(
    inventory: List<BloodAvailability> = emptyList(),
    updatedAtLabel: String = "Verified"
): Organization = Organization(
    id = id,
    name = name,
    type = OrganizationType.fromApiValue(type),
    address = address,
    city = city,
    state = state,
    distanceKm = distanceKm,
    phone = phone,
    email = email,
    operatingHours = operatingHours ?: "Contact for hours",
    isVerified = true,
    updatedAtLabel = updatedAtLabel,
    inventory = inventory
)

fun InventoryItemDto.toDomain(): BloodAvailability? {
    val group = BloodGroup.fromApiValue(bloodGroup) ?: return null
    return BloodAvailability(
        bloodGroup = group,
        unitsAvailable = unitsAvailable,
        level = AvailabilityLevel.fromApiValue(status)
    )
}

fun OrganizationDetailDto.toDomain(): Organization {
    val domainInventory = inventories.mapNotNull { it.toDomain() }
    val latestUpdate = inventories.firstOrNull()?.updatedAt?.take(10)
    return Organization(
        id = id,
        name = name,
        type = OrganizationType.fromApiValue(type),
        address = address,
        city = city,
        state = state,
        distanceKm = null,
        phone = phone,
        email = email,
        operatingHours = operatingHours ?: "Contact for hours",
        isVerified = true,
        updatedAtLabel = latestUpdate?.let { "Updated $it" } ?: "Verified",
        inventory = domainInventory
    )
}

fun BloodRequestDto.toDomain(): BloodRequest {
    val matchedOrg = responses.firstOrNull {
        it.status == "ACCEPTED" || it.status == "PARTIALLY_FULFILLED" || it.status == "FULFILLED"
    }?.organization?.name

    val orgResponders = responses.mapNotNull { resp ->
        val orgName = resp.organization?.name ?: return@mapNotNull null
        RequestResponder(
            id = resp.id,
            responderName = orgName,
            responderType = ResponderType.ORGANIZATION,
            status = when (resp.status.uppercase()) {
                "FULFILLED" -> DonorResponseStatus.COMPLETED
                "REJECTED", "DECLINED" -> DonorResponseStatus.DECLINED
                else -> DonorResponseStatus.ACCEPTED
            },
            unitsCommitted = resp.unitsOffered,
            message = "Organization response: ${resp.status.lowercase().replace('_', ' ')}",
            contactPhone = contactPhone,
            respondedAtLabel = createdAt.take(10).ifBlank { "Recent" }
        )
    }

    val resolvedFulfilled = unitsFulfilled ?: responses.sumOf { it.unitsOffered }.coerceAtMost(unitsRequired)

    return BloodRequest(
        id = id,
        patientName = patientName,
        bloodGroup = BloodGroup.fromApiValue(bloodGroup) ?: BloodGroup.O_POSITIVE,
        unitsNeeded = unitsRequired,
        hospitalName = hospitalName.orEmpty(),
        address = address,
        city = city,
        state = state,
        contactPhone = contactPhone,
        urgency = RequestUrgency.fromApiValue(urgency),
        notes = notes.orEmpty(),
        status = RequestStatus.fromApiValue(status),
        createdAtLabel = createdAt.take(10).ifBlank { "Recent" },
        matchedOrganizationName = matchedOrg,
        unitsFulfilled = resolvedFulfilled,
        distanceKm = distanceKm,
        responders = orgResponders
    )
}

fun NotificationDto.toDomain(): AppNotification = AppNotification(
    id = id,
    title = title,
    message = message,
    category = NotificationCategory.fromApiValue(type),
    timestampLabel = createdAt.take(10).ifBlank { "Recent" },
    isRead = isRead,
    relatedRequestId = referenceId
)
