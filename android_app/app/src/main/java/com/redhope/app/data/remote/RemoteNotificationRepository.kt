package com.redhope.app.data.remote

import com.redhope.app.data.local.LocalPhase2Store
import com.redhope.app.data.remote.dto.NotificationPreferencesDto
import com.redhope.app.data.remote.dto.NotificationsResponseDto
import com.redhope.app.data.remote.dto.UpdateNotificationPreferencesDto
import com.redhope.app.data.remote.dto.toDomain
import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.NotificationPreferences
import com.redhope.app.domain.repository.NotificationRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.serialization.encodeToString
import java.io.IOException
import java.util.UUID

class RemoteNotificationRepository(
    private val apiClient: ApiClient,
    private val localStore: LocalPhase2Store? = null
) : NotificationRepository {

    private val _notifications = MutableStateFlow(localStore?.loadLocalNotifications().orEmpty())
    override val notifications: StateFlow<List<AppNotification>> = _notifications.asStateFlow()

    private val _preferences = MutableStateFlow(
        localStore?.loadNotificationPreferences() ?: NotificationPreferences()
    )
    override val preferences: StateFlow<NotificationPreferences> = _preferences.asStateFlow()

    override suspend fun refreshNotifications(): Result<Unit> = runCatching {
        val raw = apiClient.get("/api/v1/notifications?limit=50")
        val response = apiClient.json.decodeFromString<NotificationsResponseDto>(raw)
        val remoteItems = response.items.map { it.toDomain() }
        val localItems = localStore?.loadLocalNotifications().orEmpty()
        val merged = (localItems + remoteItems).distinctBy { it.id }
        _notifications.value = merged
    }

    override suspend fun refreshPreferences(): Result<Unit> {
        val remoteResult = runCatching {
            val raw = apiClient.get("/api/v1/notifications/preferences")
            apiClient.json.decodeFromString<NotificationPreferencesDto>(raw).toDomain(_preferences.value)
        }
        return remoteResult.fold(
            onSuccess = { prefs ->
                _preferences.value = prefs
                localStore?.saveNotificationPreferences(prefs)
                Result.success(Unit)
            },
            onFailure = { error ->
                if (localStore != null && (error is ApiException && error.statusCode in setOf(404, 405, 501) || error is IOException)) {
                    Result.success(Unit)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    override suspend fun markAsRead(notificationId: String) {
        val isLocalOnly = localStore?.loadLocalNotifications()?.any { it.id == notificationId } == true
        if (isLocalOnly) {
            _notifications.update { items ->
                items.map { if (it.id == notificationId) it.copy(isRead = true) else it }
            }
            persistLocalNotifications()
            return
        }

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
            persistLocalNotifications()
        }.onFailure {
            if (localStore != null) {
                _notifications.update { items -> items.map { it.copy(isRead = true) } }
                persistLocalNotifications()
            }
        }
    }

    override suspend fun updatePreferences(
        preferences: NotificationPreferences
    ): Result<NotificationPreferences> {
        val remoteResult = runCatching {
            val body = apiClient.json.encodeToString(
                UpdateNotificationPreferencesDto(
                    requestAlerts = preferences.donorRequestAlerts,
                    requestUpdates = preferences.requestUpdates,
                    campReminders = preferences.campReminders,
                    donationReminders = preferences.donationEligibilityReminders,
                    campaignUpdates = preferences.campaignUpdates
                )
            )
            val raw = apiClient.patch("/api/v1/notifications/preferences", body)
            apiClient.json.decodeFromString<NotificationPreferencesDto>(raw).toDomain(preferences)
        }

        return remoteResult.fold(
            onSuccess = { synced ->
                _preferences.value = synced
                localStore?.saveNotificationPreferences(synced)
                Result.success(synced)
            },
            onFailure = { error ->
                if (localStore != null && ((error is ApiException && error.statusCode in setOf(404, 405, 501)) || error is IOException)) {
                    _preferences.value = preferences
                    localStore.saveNotificationPreferences(preferences)
                    Result.success(preferences)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    override suspend fun recordLocalReminder(
        title: String,
        message: String,
        category: NotificationCategory,
        relatedRequestId: String?
    ) {
        val item = AppNotification(
            id = "local-notif-${UUID.randomUUID()}",
            title = title,
            message = message,
            category = category,
            timestampLabel = "Just now",
            isRead = false,
            relatedRequestId = relatedRequestId
        )
        _notifications.update { listOf(item) + it }
        persistLocalNotifications()
    }

    private fun persistLocalNotifications() {
        localStore?.let { store ->
            val localOnly = _notifications.value.filter { it.id.startsWith("local-notif-") }
            store.saveLocalNotifications(localOnly)
        }
    }
}
