package com.redhope.app.data.notification

import android.content.Context
import android.content.Intent
import com.redhope.app.MainActivity

/** Builds and reads the intents that open a blood request from a system notification. */
object NotificationIntents {
    private const val EXTRA_REQUEST_ID = "com.redhope.app.extra.REQUEST_ID"

    fun openRequest(context: Context, requestId: String): Intent =
        Intent(context, MainActivity::class.java)
            .putExtra(EXTRA_REQUEST_ID, requestId)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)

    fun openApp(context: Context): Intent =
        Intent(context, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)

    fun requestIdFrom(intent: Intent?): String? = intent?.getStringExtra(EXTRA_REQUEST_ID)
}
