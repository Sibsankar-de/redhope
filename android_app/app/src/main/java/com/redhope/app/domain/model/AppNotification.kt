package com.redhope.app.domain.model

enum class NotificationCategory(val displayName: String) {
    REQUEST_UPDATE("Request Update"),
    AVAILABILITY_ALERT("Availability"),
    SYSTEM("System");

    companion object {
        fun fromApiValue(value: String): NotificationCategory = when {
            value.contains("REQUEST", ignoreCase = true) -> REQUEST_UPDATE
            value.contains("INVENTORY", ignoreCase = true) ||
                value.contains("AVAILABILITY", ignoreCase = true) -> AVAILABILITY_ALERT
            else -> SYSTEM
        }
    }
}

data class AppNotification(
    val id: String,
    val title: String,
    val message: String,
    val category: NotificationCategory,
    val timestampLabel: String,
    val isRead: Boolean,
    val relatedRequestId: String? = null
)
