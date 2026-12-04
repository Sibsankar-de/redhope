package com.redhope.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import com.redhope.app.di.AppContainer
import com.redhope.app.domain.model.ThemeMode
import com.redhope.app.ui.navigation.RedHopeApp
import com.redhope.app.ui.theme.RedHopeTheme

class MainActivity : ComponentActivity() {
    private val appContainer by lazy { AppContainer(applicationContext) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val appPrefs by appContainer.ecosystemRepository.preferences.collectAsState()
            val darkTheme = when (appPrefs.themeMode) {
                ThemeMode.SYSTEM -> isSystemInDarkTheme()
                ThemeMode.LIGHT -> false
                ThemeMode.DARK -> true
            }
            RedHopeTheme(darkTheme = darkTheme) {
                RedHopeApp(container = appContainer)
            }
        }
    }
}
