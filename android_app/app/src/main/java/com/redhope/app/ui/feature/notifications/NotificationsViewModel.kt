package com.redhope.app.ui.feature.notifications

import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.NotificationPreferences
import com.redhope.app.domain.repository.NotificationRepository
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class NotificationsViewModel(
    private val notificationRepository: NotificationRepository,
    dispatcher: CoroutineDispatcher = Dispatchers.Main.immediate
) {
    private val scope = CoroutineScope(SupervisorJob() + dispatcher)

    val notifications: StateFlow<List<AppNotification>> = notificationRepository.notifications
    val preferences: StateFlow<NotificationPreferences> = notificationRepository.preferences

    private val _selectedCategory = MutableStateFlow<NotificationCategory?>(null)
    val selectedCategory: StateFlow<NotificationCategory?> = _selectedCategory.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        scope.launch {
            notificationRepository.refreshNotifications()
            notificationRepository.refreshPreferences()
        }
    }

    fun selectCategory(category: NotificationCategory?) {
        _selectedCategory.value = category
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

    fun updatePreferences(updated: NotificationPreferences) {
        scope.launch {
            notificationRepository.updatePreferences(updated)
        }
    }
}
