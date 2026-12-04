package com.redhope.app.domain.model

enum class CampaignCategory(val displayName: String) {
    AWARENESS("Awareness"),
    URGENT_DRIVE("Urgent Drive"),
    RURAL_OUTREACH("Rural Outreach"),
    YOUTH_DRIVE("Youth Drive")
}

enum class VolunteerRole(val displayName: String) {
    DONOR_MOBILIZER("Donor Mobilizer"),
    CAMP_LOGISTICS("Camp Logistics"),
    RURAL_OUTREACH("Rural Outreach"),
    AWARENESS_LEAD("Awareness Lead")
}

data class DonationCamp(
    val id: String,
    val title: String,
    val organizerName: String,
    val address: String,
    val city: String,
    val state: String,
    val dateLabel: String,
    val timeWindow: String,
    val distanceKm: Double? = null,
    val targetBloodGroups: List<BloodGroup> = emptyList(),
    val registeredCount: Int = 0,
    val capacity: Int = 50,
    val isRegistered: Boolean = false,
    val reminderEnabled: Boolean = false,
    val description: String = "",
    val isRuralOutreach: Boolean = false,
    val partnerBadge: String = "Verified Organizer"
)

data class CommunityCampaign(
    val id: String,
    val title: String,
    val organizerName: String,
    val category: CampaignCategory,
    val summary: String,
    val city: String,
    val dateRangeLabel: String,
    val participantsCount: Int = 0,
    val isJoined: Boolean = false,
    val isRuralOutreach: Boolean = false
)

data class RegionalInitiative(
    val id: String,
    val title: String,
    val regionLabel: String,
    val city: String,
    val state: String,
    val partnerOrganizationName: String,
    val partnerType: OrganizationType,
    val focusArea: String,
    val targetDonors: Int,
    val volunteersCount: Int,
    val isVolunteering: Boolean = false,
    val myVolunteerRole: VolunteerRole? = null,
    val volunteerParticipationId: String? = null,
    val isRuralOutreach: Boolean = false
)

data class PersonalizedAwareness(
    val id: String,
    val title: String,
    val message: String,
    val actionLabel: String,
    val campaignId: String? = null,
    val isRuralFocused: Boolean = false
)

object AwarenessEngine {
    fun buildRecommendations(
        userCity: String,
        userBloodGroup: BloodGroup?,
        isEligible: Boolean,
        campaigns: List<CommunityCampaign>
    ): List<PersonalizedAwareness> {
        val items = mutableListOf<PersonalizedAwareness>()
        val cityLabel = userCity.trim().ifBlank { "your region" }

        if (isEligible && userBloodGroup != null) {
            items += PersonalizedAwareness(
                id = "awareness_eligible_${userBloodGroup.apiValue}",
                title = "You're eligible to donate ${userBloodGroup.label} in $cityLabel",
                message = "Hospitals in $cityLabel need ${userBloodGroup.label} donors. Join a nearby camp or awareness drive.",
                actionLabel = "Explore Camps",
                isRuralFocused = false
            )
        }

        val ruralCampaign = campaigns.firstOrNull {
            it.isRuralOutreach || it.category == CampaignCategory.RURAL_OUTREACH
        }
        if (ruralCampaign != null) {
            items += PersonalizedAwareness(
                id = "awareness_rural_${ruralCampaign.id}",
                title = "Rural Outreach: ${ruralCampaign.title}",
                message = "${ruralCampaign.summary} (${ruralCampaign.city})",
                actionLabel = if (ruralCampaign.isJoined) "Joined" else "Join Drive",
                campaignId = ruralCampaign.id,
                isRuralFocused = true
            )
        }

        return items.take(2)
    }
}
