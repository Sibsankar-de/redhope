package com.redhope.app

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import com.redhope.app.data.notification.NotificationIntents
import com.redhope.app.di.AppContainer
import com.redhope.app.domain.model.ThemeMode
import com.redhope.app.ui.navigation.RedHopeApp
import com.redhope.app.ui.theme.RedHopeTheme
import kotlinx.coroutines.flow.MutableStateFlow

class MainActivity : ComponentActivity() {
    private val appContainer by lazy { AppContainer(applicationContext) }

    /** A blood request a tapped notification asked to open, until the UI opens it. */
    private val pendingRequestId = MutableStateFlow<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (savedInstanceState == null) {
            pendingRequestId.value = NotificationIntents.requestIdFrom(intent)
        }
        setContent {
            val appPrefs by appContainer.ecosystemRepository.preferences.collectAsState()
            val requestToOpen by pendingRequestId.collectAsState()
            val darkTheme = when (appPrefs.themeMode) {
                ThemeMode.SYSTEM -> isSystemInDarkTheme()
                ThemeMode.LIGHT -> false
                ThemeMode.DARK -> true
            }
            RedHopeTheme(darkTheme = darkTheme) {
                RedHopeApp(
                    container = appContainer,
                    pendingRequestId = requestToOpen,
                    onPendingRequestOpened = { pendingRequestId.value = null }
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        NotificationIntents.requestIdFrom(intent)?.let { pendingRequestId.value = it }
    }
}
