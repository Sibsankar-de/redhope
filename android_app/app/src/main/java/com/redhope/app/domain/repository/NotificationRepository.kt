package com.redhope.app.domain.repository

import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.NotificationPreferences
import kotlinx.coroutines.flow.StateFlow

interface NotificationRepository {
    val notifications: StateFlow<List<AppNotification>>

    val preferences: StateFlow<NotificationPreferences>

    suspend fun refreshNotifications(): Result<Unit>

    suspend fun markAsRead(notificationId: String)

    suspend fun markAllAsRead()

    suspend fun refreshPreferences(): Result<Unit> = Result.success(Unit)

    suspend fun updatePreferences(preferences: NotificationPreferences): Result<NotificationPreferences>

    suspend fun recordLocalReminder(
        title: String,
        message: String,
        category: NotificationCategory,
        relatedRequestId: String? = null
    )
}
