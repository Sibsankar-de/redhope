package com.redhope.app.data.notification

import android.Manifest
import android.app.PendingIntent
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.redhope.app.R
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.PushNotification
import com.redhope.app.domain.repository.NotificationPresenter

private enum class AlertChannel(
    val id: String,
    val title: String,
    val importance: Int,
    val priority: Int
) {
    BLOOD_ALERTS(
        id = "blood_alerts",
        title = "Urgent blood alerts",
        importance = NotificationManagerCompat.IMPORTANCE_HIGH,
        priority = NotificationCompat.PRIORITY_HIGH
    ),
    UPDATES(
        id = "request_updates",
        title = "Request updates",
        importance = NotificationManagerCompat.IMPORTANCE_DEFAULT,
        priority = NotificationCompat.PRIORITY_DEFAULT
    );

    companion object {
        fun forCategory(category: NotificationCategory): AlertChannel =
            if (category == NotificationCategory.DONOR_REQUEST) BLOOD_ALERTS else UPDATES
    }
}

/** Shows push notifications as Android system notifications; tapping opens the related request. */
class AndroidNotificationPresenter(context: Context) : NotificationPresenter {
    private val appContext = context.applicationContext
    private val manager = NotificationManagerCompat.from(appContext)

    init {
        AlertChannel.entries.forEach { channel ->
            manager.createNotificationChannel(
                NotificationChannelCompat.Builder(channel.id, channel.importance)
                    .setName(channel.title)
                    .build()
            )
        }
    }

    override fun show(notification: PushNotification) {
        if (!canPostNotifications()) return

        val channel = AlertChannel.forCategory(notification.category)
        val intent = notification.requestId
            ?.let { NotificationIntents.openRequest(appContext, it) }
            ?: NotificationIntents.openApp(appContext)
        val contentIntent = PendingIntent.getActivity(
            appContext,
            notification.id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val built = NotificationCompat.Builder(appContext, channel.id)
            .setSmallIcon(R.drawable.ic_stat_redhope)
            .setContentTitle(notification.title)
            .setContentText(notification.message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(notification.message))
            .setPriority(channel.priority)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setContentIntent(contentIntent)
            .setAutoCancel(true)
            .build()

        try {
            manager.notify(notification.id.hashCode(), built)
        } catch (_: SecurityException) {
            // Permission was revoked between the check and the post; the in-app list still has it.
        }
    }

    private fun canPostNotifications(): Boolean =
        manager.areNotificationsEnabled() &&
            (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
                ContextCompat.checkSelfPermission(appContext, Manifest.permission.POST_NOTIFICATIONS) ==
                PackageManager.PERMISSION_GRANTED)
}
