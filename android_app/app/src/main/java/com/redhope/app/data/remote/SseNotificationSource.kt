package com.redhope.app.data.remote

import com.redhope.app.data.remote.dto.NotificationDto
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.PushNotification
import com.redhope.app.domain.repository.PushNotificationSource
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.flow.map

private const val NOTIFICATION_EVENT = "notification"

/** Live notifications over the backend's server-sent event stream. */
class SseNotificationSource(
    private val apiClient: ApiClient
) : PushNotificationSource {

    override fun notifications(): Flow<PushNotification> =
        apiClient.eventStream("/api/v1/notifications/stream")
            .filter { it.event == NOTIFICATION_EVENT }
            .map { event ->
                val dto = apiClient.json.decodeFromString<NotificationDto>(event.data)
                PushNotification(
                    id = dto.id,
                    title = dto.title,
                    message = dto.message,
                    category = NotificationCategory.fromApiValue(dto.type),
                    requestId = dto.referenceId
                )
            }

    override fun isPermanentFailure(error: Throwable): Boolean =
        error is ApiException && error.statusCode in setOf(401, 403)
}
