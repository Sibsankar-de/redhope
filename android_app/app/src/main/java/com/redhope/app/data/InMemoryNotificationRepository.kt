package com.redhope.app.data

import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.repository.NotificationRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

class InMemoryNotificationRepository(
    initialItems: List<AppNotification> = SeedData.initialNotifications
) : NotificationRepository {

    private val _notifications = MutableStateFlow(initialItems)
    override val notifications: StateFlow<List<AppNotification>> = _notifications.asStateFlow()

    override suspend fun markAsRead(notificationId: String) {
        _notifications.update { items ->
            items.map { item ->
                if (item.id == notificationId) item.copy(isRead = true) else item
            }
        }
    }

    override suspend fun markAllAsRead() {
        _notifications.update { items ->
            items.map { it.copy(isRead = true) }
        }
    }

    override suspend fun addNotification(notification: AppNotification) {
        _notifications.update { items ->
            listOf(notification) + items
        }
    }
}
