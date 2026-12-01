package com.redhope.app.domain.model

enum class NotificationCategory(val displayName: String) {
    REQUEST_UPDATE("Request Update"),
    AVAILABILITY_ALERT("Availability"),
    SYSTEM("System")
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
