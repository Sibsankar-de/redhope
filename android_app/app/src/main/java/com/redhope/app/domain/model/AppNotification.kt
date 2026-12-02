package com.redhope.app.domain.model

enum class NotificationCategory(val displayName: String) {
    DONOR_REQUEST("Donor Request"),
    REQUEST_UPDATE("Request Update"),
    AVAILABILITY_ALERT("Availability"),
    CAMP_REMINDER("Camp Reminder"),
    DONATION_REMINDER("Donation Reminder"),
    CAMPAIGN("Community"),
    SYSTEM("System");

    companion object {
        fun fromApiValue(value: String): NotificationCategory = when {
            value.contains("DONOR_REQUEST", ignoreCase = true) ||
                value.contains("DONOR_RESPONSE", ignoreCase = true) -> DONOR_REQUEST
            value.contains("CAMP_REMINDER", ignoreCase = true) -> CAMP_REMINDER
            value.contains("DONATION_REMINDER", ignoreCase = true) -> DONATION_REMINDER
            value.contains("CAMPAIGN", ignoreCase = true) -> CAMPAIGN
            value.contains("REQUEST", ignoreCase = true) -> REQUEST_UPDATE
            value.contains("INVENTORY", ignoreCase = true) ||
                value.contains("AVAILABILITY", ignoreCase = true) -> AVAILABILITY_ALERT
            else -> SYSTEM
        }
    }
}

data class NotificationPreferences(
    val donorRequestAlerts: Boolean = true,
    val requestUpdates: Boolean = true,
    val urgentRequestsOnly: Boolean = false,
    val maxAlertRadiusKm: Int = 25,
    val campReminders: Boolean = true,
    val donationEligibilityReminders: Boolean = true,
    val campaignUpdates: Boolean = true
)

data class AppNotification(
    val id: String,
    val title: String,
    val message: String,
    val category: NotificationCategory,
    val timestampLabel: String,
    val isRead: Boolean,
    val relatedRequestId: String? = null
)
