package com.redhope.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.redhope.app.di.AppContainer
import com.redhope.app.ui.navigation.RedHopeApp
import com.redhope.app.ui.theme.RedHopeTheme

class MainActivity : ComponentActivity() {
    private val appContainer by lazy { AppContainer(applicationContext) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            RedHopeTheme {
                RedHopeApp(container = appContainer)
            }
        }
    }
}
