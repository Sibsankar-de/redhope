package com.redhope.app.data.remote

import com.redhope.app.data.remote.dto.NotificationsResponseDto
import com.redhope.app.data.remote.dto.toDomain
import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.repository.NotificationRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

class RemoteNotificationRepository(
    private val apiClient: ApiClient
) : NotificationRepository {

    private val _notifications = MutableStateFlow<List<AppNotification>>(emptyList())
    override val notifications: StateFlow<List<AppNotification>> = _notifications.asStateFlow()

    override suspend fun refreshNotifications(): Result<Unit> = runCatching {
        val raw = apiClient.get("/api/v1/notifications?limit=50")
        val response = apiClient.json.decodeFromString<NotificationsResponseDto>(raw)
        _notifications.value = response.items.map { it.toDomain() }
    }

    override suspend fun markAsRead(notificationId: String) {
        runCatching {
            apiClient.patch("/api/v1/notifications/$notificationId/read")
        }.onSuccess {
            _notifications.update { items ->
                items.map { if (it.id == notificationId) it.copy(isRead = true) else it }
            }
        }
    }

    override suspend fun markAllAsRead() {
        runCatching {
            apiClient.patch("/api/v1/notifications/read-all")
        }.onSuccess {
            _notifications.update { items ->
                items.map { it.copy(isRead = true) }
            }
        }
    }
}
