package com.redhope.app.ui.theme

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext

@Immutable
data class RedHopeStatusColors(
    val success: Color,
    val onSuccessContainer: Color,
    val successContainer: Color,
    val warning: Color,
    val onWarningContainer: Color,
    val warningContainer: Color,
    val info: Color,
    val onInfoContainer: Color,
    val infoContainer: Color
)

private val LightStatusColors = RedHopeStatusColors(
    success = StatusSuccessLight,
    onSuccessContainer = StatusSuccessLight,
    successContainer = StatusSuccessContainerLight,
    warning = StatusWarningLight,
    onWarningContainer = StatusWarningLight,
    warningContainer = StatusWarningContainerLight,
    info = StatusInfoLight,
    onInfoContainer = StatusInfoLight,
    infoContainer = StatusInfoContainerLight
)

private val DarkStatusColors = RedHopeStatusColors(
    success = StatusSuccessDark,
    onSuccessContainer = StatusSuccessDark,
    successContainer = StatusSuccessContainerDark,
    warning = StatusWarningDark,
    onWarningContainer = StatusWarningDark,
    warningContainer = StatusWarningContainerDark,
    info = StatusInfoDark,
    onInfoContainer = StatusInfoDark,
    infoContainer = StatusInfoContainerDark
)

val LocalRedHopeStatusColors = staticCompositionLocalOf { LightStatusColors }

private val DarkColorScheme = darkColorScheme(
    primary = RedTertiary,
    onPrimary = SwissCharcoal,
    primaryContainer = RedContainerDark,
    onPrimaryContainer = RedOnContainerDark,
    secondary = RedSecondary,
    onSecondary = SwissWhite,
    tertiary = RedPrimary,
    background = SwissDarkBackground,
    onBackground = SwissDarkOnSurface,
    surface = SwissDarkSurface,
    onSurface = SwissDarkOnSurface,
    surfaceVariant = SwissDarkSurfaceVariant,
    onSurfaceVariant = SwissDarkOnSurfaceMuted,
    outline = SwissBorderDark,
    outlineVariant = SwissBorderSubtleDark,
    error = RedTertiary,
    onError = SwissCharcoal,
    errorContainer = RedContainerDark,
    onErrorContainer = RedOnContainerDark
)

private val LightColorScheme = lightColorScheme(
    primary = RedPrimaryLight,
    onPrimary = SwissWhite,
    primaryContainer = RedContainerLight,
    onPrimaryContainer = RedOnContainerLight,
    secondary = RedSecondaryLight,
    onSecondary = SwissWhite,
    tertiary = RedTertiaryLight,
    background = SwissOffWhite,
    onBackground = SwissCharcoal,
    surface = SwissWhite,
    onSurface = SwissCharcoal,
    surfaceVariant = SwissSurfaceMutedLight,
    onSurfaceVariant = SwissCharcoalMuted,
    outline = SwissBorderLight,
    outlineVariant = SwissBorderSubtleLight,
    error = RedPrimary,
    onError = SwissWhite,
    errorContainer = RedContainerLight,
    onErrorContainer = RedOnContainerLight
)

@Composable
fun RedHopeTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    dynamicColor: Boolean = false,
    content: @Composable () -> Unit
) {
    val colorScheme = when {
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val context = LocalContext.current
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }

        darkTheme -> DarkColorScheme
        else -> LightColorScheme
    }

    val statusColors = if (darkTheme) DarkStatusColors else LightStatusColors

    CompositionLocalProvider(LocalRedHopeStatusColors provides statusColors) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = Typography,
            shapes = RedHopeShapes,
            content = content
        )
    }
}
