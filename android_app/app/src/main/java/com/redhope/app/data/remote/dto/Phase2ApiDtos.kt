package com.redhope.app.data.remote.dto

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.CampaignCategory
import com.redhope.app.domain.model.CommunityCampaign
import com.redhope.app.domain.model.DonationCamp
import com.redhope.app.domain.model.DonationRecord
import com.redhope.app.domain.model.DonorEligibilityStatus
import com.redhope.app.domain.model.DonorMilestone
import com.redhope.app.domain.model.DonorNetworkCalculator
import com.redhope.app.domain.model.DonorStats
import com.redhope.app.domain.model.MilestoneTier
import com.redhope.app.domain.model.NotificationPreferences
import com.redhope.app.domain.model.RequestProgressUpdate
import com.redhope.app.domain.model.RequestStatus
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class DonorRespondRequestDto(
    val status: String,
    val message: String? = null
)

@Serializable
data class CreateRequestUpdateDto(
    val title: String,
    val message: String
)

@Serializable
data class UpdateFulfilmentDto(
    val unitsFulfilled: Int,
    val note: String? = null
)

@Serializable
data class BloodRequestUpdateDto(
    val id: String,
    val title: String,
    val message: String,
    val authorName: String = "Coordinator",
    val statusSnapshot: String = "OPEN",
    val createdAt: String = ""
) {
    fun toDomain(): RequestProgressUpdate = RequestProgressUpdate(
        id = id,
        title = title,
        description = message,
        timestampLabel = createdAt.take(10).ifBlank { "Recent" },
        authorName = authorName,
        status = RequestStatus.fromApiValue(statusSnapshot)
    )
}

@Serializable
data class DonationOrganizationDto(
    val id: String,
    val name: String,
    val city: String = "",
    val state: String = ""
)

@Serializable
data class DonationCampRefDto(
    val id: String,
    val title: String,
    val venueName: String = ""
)

@Serializable
data class DonationRecordDto(
    val id: String,
    val bloodGroup: String,
    val unitsDonated: Int = 1,
    val donationDate: String = "",
    val notes: String? = null,
    val organization: DonationOrganizationDto? = null,
    val camp: DonationCampRefDto? = null
) {
    fun toDomain(): DonationRecord = DonationRecord(
        id = id,
        donationDate = donationDate.take(10),
        organizationName = organization?.name ?: camp?.venueName ?: "Verified Blood Bank",
        city = organization?.city.orEmpty(),
        bloodGroup = BloodGroup.fromApiValue(bloodGroup) ?: BloodGroup.O_POSITIVE,
        unitsDonated = unitsDonated,
        campName = camp?.title,
        notes = notes.orEmpty()
    )
}

@Serializable
data class DonorMilestoneDto(
    val id: String = "",
    val tier: String,
    val title: String,
    val description: String = "",
    val achievedAt: String = ""
)

@Serializable
data class DonorEligibilityDto(
    val isEligible: Boolean = true,
    val nextEligibleDate: String? = null,
    val daysRemaining: Int = 0
)

@Serializable
data class DonorSummaryDto(
    val totalDonations: Int = 0,
    val totalUnitsDonated: Int = 0,
    val milestones: List<DonorMilestoneDto> = emptyList(),
    val eligibility: DonorEligibilityDto = DonorEligibilityDto()
) {
    fun toDomain(history: List<DonationRecord>): DonorStats {
        val unlockedByTier = milestones.associateBy { it.tier.uppercase() }
        val defaultStats = DonorNetworkCalculator.computeStats(history)
        val mergedMilestones = defaultStats.milestones.map { spec ->
            val unlocked = unlockedByTier[spec.id]
            if (unlocked != null) {
                spec.copy(
                    title = unlocked.title,
                    description = unlocked.description.ifBlank { spec.description },
                    isUnlocked = true
                )
            } else {
                spec
            }
        }
        val status = if (eligibility.isEligible) {
            DonorEligibilityStatus.ELIGIBLE
        } else {
            DonorEligibilityStatus.COOLDOWN
        }
        return DonorStats(
            totalDonations = totalDonations,
            totalUnits = totalUnitsDonated,
            eligibilityStatus = status,
            daysUntilEligible = eligibility.daysRemaining,
            nextEligibleDateLabel = eligibility.nextEligibleDate?.take(10) ?: "Ready now",
            milestones = mergedMilestones
        )
    }
}

@Serializable
data class CampOrganizationDto(
    val id: String,
    val name: String,
    val phone: String? = null
)

@Serializable
data class CampCountDto(
    val registrations: Int = 0
)

@Serializable
data class CampDto(
    val id: String,
    val title: String,
    val description: String? = null,
    val venueName: String = "",
    val address: String = "",
    val city: String = "",
    val state: String = "",
    val startTime: String = "",
    val endTime: String = "",
    val capacity: Int? = null,
    val distanceKm: Double? = null,
    val organization: CampOrganizationDto? = null,
    @SerialName("_count")
    val count: CampCountDto? = null
) {
    fun toDomain(isRegistered: Boolean = false, reminderEnabled: Boolean = false): DonationCamp {
        val date = startTime.take(10).ifBlank { "Upcoming" }
        val startHm = startTime.drop(11).take(5)
        val endHm = endTime.drop(11).take(5)
        val timeWindow = if (startHm.isNotBlank() && endHm.isNotBlank()) {
            "$startHm - $endHm"
        } else {
            "Check venue schedule"
        }
        return DonationCamp(
            id = id,
            title = title,
            organizerName = organization?.name ?: venueName,
            address = if (venueName.isNotBlank()) "$venueName, $address" else address,
            city = city,
            state = state,
            dateLabel = date,
            timeWindow = timeWindow,
            distanceKm = distanceKm,
            targetBloodGroups = emptyList(),
            registeredCount = count?.registrations ?: 0,
            capacity = capacity ?: 100,
            isRegistered = isRegistered,
            reminderEnabled = reminderEnabled,
            description = description.orEmpty()
        )
    }
}

@Serializable
data class CampRegistrationDto(
    val id: String,
    val campId: String,
    val status: String
)

@Serializable
data class RegisterCampRequestDto(
    val notes: String? = null
)

@Serializable
data class CampaignOrganizationDto(
    val id: String,
    val name: String,
    val city: String? = null
)

@Serializable
data class CampaignCountDto(
    val participants: Int = 0
)

@Serializable
data class CampaignDto(
    val id: String,
    val title: String,
    val description: String = "",
    val targetBloodGroup: String? = null,
    val city: String? = null,
    val startDate: String = "",
    val endDate: String = "",
    val organization: CampaignOrganizationDto? = null,
    @SerialName("_count")
    val count: CampaignCountDto? = null
) {
    fun toDomain(isJoined: Boolean = false): CommunityCampaign {
        val category = if (targetBloodGroup != null) {
            CampaignCategory.URGENT_DRIVE
        } else {
            CampaignCategory.AWARENESS
        }
        val start = startDate.take(10)
        val end = endDate.take(10)
        val range = if (start.isNotBlank() && end.isNotBlank()) "$start to $end" else "Active"
        return CommunityCampaign(
            id = id,
            title = title,
            organizerName = organization?.name ?: "RedHope Partner",
            category = category,
            summary = description,
            city = city ?: organization?.city ?: "All Cities",
            dateRangeLabel = range,
            participantsCount = count?.participants ?: 0,
            isJoined = isJoined
        )
    }
}

@Serializable
data class NotificationPreferencesDto(
    val requestAlerts: Boolean = true,
    val requestUpdates: Boolean = true,
    val campReminders: Boolean = true,
    val donationReminders: Boolean = true,
    val campaignUpdates: Boolean = true
) {
    fun toDomain(existing: NotificationPreferences): NotificationPreferences = existing.copy(
        donorRequestAlerts = requestAlerts,
        requestUpdates = requestUpdates,
        campReminders = campReminders,
        donationEligibilityReminders = donationReminders,
        campaignUpdates = campaignUpdates
    )
}

@Serializable
data class UpdateNotificationPreferencesDto(
    val requestAlerts: Boolean,
    val requestUpdates: Boolean,
    val campReminders: Boolean,
    val donationReminders: Boolean,
    val campaignUpdates: Boolean
)

@Serializable
data class LogMyDonationRequestDto(
    val bloodGroup: String,
    val unitsDonated: Int,
    val donationDate: String? = null,
    val organizationName: String? = null,
    val city: String? = null,
    val campName: String? = null,
    val notes: String? = null
)

@Serializable
data class LogMyDonationResponseDto(
    val record: DonationRecordDto
)
