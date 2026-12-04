package com.redhope.app.domain.model

/** A notification delivered live to the app as it happens on the server. */
data class PushNotification(
    val id: String,
    val title: String,
    val message: String,
    val category: NotificationCategory,
    val requestId: String?
)
