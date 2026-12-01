package com.redhope.app.ui.feature.notifications

import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.repository.NotificationRepository
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

class NotificationsViewModel(
    private val notificationRepository: NotificationRepository,
    dispatcher: CoroutineDispatcher = Dispatchers.Main.immediate
) {
    private val scope = CoroutineScope(SupervisorJob() + dispatcher)

    val notifications: StateFlow<List<AppNotification>> = notificationRepository.notifications

    init {
        refresh()
    }

    fun refresh() {
        scope.launch {
            notificationRepository.refreshNotifications()
        }
    }

    fun markAsRead(notificationId: String) {
        scope.launch {
            notificationRepository.markAsRead(notificationId)
        }
    }

    fun markAllAsRead() {
        scope.launch {
            notificationRepository.markAllAsRead()
        }
    }
}
