package com.redhope.app.domain.model

enum class CampaignCategory(val displayName: String) {
    AWARENESS("Awareness"),
    URGENT_DRIVE("Urgent Drive"),
    RURAL_OUTREACH("Rural Outreach"),
    YOUTH_DRIVE("Youth Drive")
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
    val description: String = ""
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
    val isJoined: Boolean = false
)
