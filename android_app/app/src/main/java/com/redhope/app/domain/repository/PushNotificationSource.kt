package com.redhope.app.domain.repository

import com.redhope.app.domain.model.PushNotification
import kotlinx.coroutines.flow.Flow

/** A live connection that emits notifications for the signed-in user. */
interface PushNotificationSource {
    /** Completes or fails when the connection ends; collect again to reconnect. */
    fun notifications(): Flow<PushNotification>

    /** True when reconnecting cannot succeed, e.g. the session is no longer valid. */
    fun isPermanentFailure(error: Throwable): Boolean
}

/** Shows a notification to the user outside the app's own screens. */
fun interface NotificationPresenter {
    fun show(notification: PushNotification)
}
