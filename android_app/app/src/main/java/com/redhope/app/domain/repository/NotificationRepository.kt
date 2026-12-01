package com.redhope.app.domain.repository

import com.redhope.app.domain.model.AppNotification
import kotlinx.coroutines.flow.StateFlow

interface NotificationRepository {
    val notifications: StateFlow<List<AppNotification>>

    suspend fun markAsRead(notificationId: String)

    suspend fun markAllAsRead()

    suspend fun addNotification(notification: AppNotification)
}
