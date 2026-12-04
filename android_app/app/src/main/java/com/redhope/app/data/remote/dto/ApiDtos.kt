package com.redhope.app.data.remote.dto

import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.AvailabilityLevel
import com.redhope.app.domain.model.BloodAvailability
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.DonorRegistration
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.Gender
import com.redhope.app.domain.model.InventoryMatch
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.model.OrganizationType
import com.redhope.app.domain.model.RequestResponder
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.domain.model.ResponderType
import com.redhope.app.domain.model.RewardPointsItem
import com.redhope.app.domain.model.UserActivityItem
import com.redhope.app.domain.model.UserActivityStats
import com.redhope.app.domain.model.UserActivitySummary
import com.redhope.app.domain.model.UserProfile
import com.redhope.app.domain.model.UserRewardsSummary
import kotlinx.serialization.Serializable

@Serializable
data class LoginRequestDto(
    val identifier: String? = null,
    val email: String? = null,
    val phone: String? = null,
    val password: String
)

@Serializable
data class RegisterRequestDto(
    val email: String? = null,
    val password: String,
    val name: String,
    val phone: String,
    val age: Int? = null,
    val gender: String? = null,
    val city: String? = null,
    val district: String? = null,
    val state: String? = null,
    val pincode: String? = null,
    val address: String? = null,
    val latitude: Double? = null,
    val longitude: Double? = null
)

@Serializable
data class UserDto(
    val id: String,
    val email: String? = null,
    val name: String,
    val phone: String? = null,
    val age: Int? = null,
    val gender: String? = null,
    val city: String? = null,
    val district: String? = null,
    val state: String? = null,
    val pincode: String? = null,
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
data class UserActivityStatsDto(
    val donationsCount: Int = 0,
    val unitsDonated: Int = 0,
    val requestsCreated: Int = 0,
    val requestsFulfilled: Int = 0,
    val donorResponsesCount: Int = 0,
    val campsRegistered: Int = 0,
    val campaignsJoined: Int = 0,
    val volunteerHours: Int = 0,
    val feedbackCount: Int = 0
)

@Serializable
data class RewardPointsItemDto(
    val label: String,
    val count: Int = 0,
    val points: Int = 0
)

@Serializable
data class UserRewardsSummaryDto(
    val totalPoints: Int = 0,
    val tier: String = "Starter",
    val nextTier: String? = null,
    val nextTierPoints: Int? = null,
    val pointsToNextTier: Int = 0,
    val breakdown: List<RewardPointsItemDto> = emptyList()
)

@Serializable
data class UserActivityItemDto(
    val id: String,
    val type: String,
    val title: String,
    val subtitle: String = "",
    val pointsEarned: Int = 0,
    val occurredAt: String = ""
)

@Serializable
data class UserProfileSummaryDto(
    val stats: UserActivityStatsDto = UserActivityStatsDto(),
    val rewards: UserRewardsSummaryDto = UserRewardsSummaryDto(),
    val recentActivities: List<UserActivityItemDto> = emptyList()
)

fun UserProfileSummaryDto.toDomain(): UserActivitySummary = UserActivitySummary(
    stats = UserActivityStats(
        donationsCount = stats.donationsCount,
        unitsDonated = stats.unitsDonated,
        requestsCreated = stats.requestsCreated,
        requestsFulfilled = stats.requestsFulfilled,
        donorResponsesCount = stats.donorResponsesCount,
        campsRegistered = stats.campsRegistered,
        campaignsJoined = stats.campaignsJoined,
        volunteerHours = stats.volunteerHours,
        feedbackCount = stats.feedbackCount
    ),
    rewards = UserRewardsSummary(
        totalPoints = rewards.totalPoints,
        tier = rewards.tier,
        nextTier = rewards.nextTier,
        nextTierPoints = rewards.nextTierPoints,
        pointsToNextTier = rewards.pointsToNextTier,
        breakdown = rewards.breakdown.map {
            RewardPointsItem(label = it.label, count = it.count, points = it.points)
        }
    ),
    recentActivities = recentActivities.map {
        UserActivityItem(
            id = it.id,
            type = it.type,
            title = it.title,
            subtitle = it.subtitle,
            pointsEarned = it.pointsEarned,
            occurredAt = it.occurredAt
        )
    }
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
    val responses: List<BloodRequestResponseDto> = emptyList(),
    val inventoryMatch: String? = null,
    /** Present on donor-matched listings: the signed-in donor's own response. */
    val donorResponses: List<OwnDonorResponseDto> = emptyList()
)

@Serializable
data class OwnDonorResponseDto(
    val status: String
)

@Serializable
data class DonorResponseSummaryDto(
    val fullName: String,
    val bloodGroup: String,
    val city: String? = null,
    val phone: String? = null
)

@Serializable
data class DonorResponseDto(
    val id: String,
    val status: String,
    val message: String? = null,
    val respondedAt: String? = null,
    val donor: DonorResponseSummaryDto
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
    email = email.orEmpty(),
    phone = phone.orEmpty(),
    city = city.orEmpty(),
    state = state.orEmpty(),
    address = address.orEmpty(),
    donorRegistration = donorOverride ?: donor?.toDomain(),
    age = age,
    gender = Gender.fromApiValue(gender),
    district = district.orEmpty(),
    pincode = pincode.orEmpty()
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
        responders = orgResponders,
        myDonorResponse = donorResponses.firstNotNullOfOrNull { respondedStatusOf(it.status) },
        inventoryMatch = InventoryMatch.fromApiValue(inventoryMatch)
    )
}

/** Null for responses the donor has not acted on yet (only alerted, or withdrawn). */
private fun respondedStatusOf(apiStatus: String): DonorResponseStatus? =
    DonorResponseStatus.entries.firstOrNull { it.apiValue.equals(apiStatus, ignoreCase = true) }

/** Donors who have not answered yet are not responders. */
fun DonorResponseDto.toResponderOrNull(): RequestResponder? {
    val responded = respondedStatusOf(status) ?: return null
    return RequestResponder(
        id = id,
        responderName = donor.fullName,
        responderType = ResponderType.DONOR,
        status = responded,
        unitsCommitted = if (responded == DonorResponseStatus.DECLINED) 0 else 1,
        message = message.orEmpty(),
        contactPhone = donor.phone.orEmpty(),
        respondedAtLabel = respondedAt?.take(10) ?: "Recent"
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
