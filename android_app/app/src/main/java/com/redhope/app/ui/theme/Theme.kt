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

@Immutable
data class RedHopeNeumorphicColors(
    val highlight: Color,
    val shadow: Color,
    val insetBackground: Color
)

private val LightStatusColors = RedHopeStatusColors(
    success = StatusSuccessLight,
    onSuccessContainer = GreenDeep,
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
    onSuccessContainer = GreenOnContainerDark,
    successContainer = StatusSuccessContainerDark,
    warning = StatusWarningDark,
    onWarningContainer = StatusWarningDark,
    warningContainer = StatusWarningContainerDark,
    info = StatusInfoDark,
    onInfoContainer = StatusInfoDark,
    infoContainer = StatusInfoContainerDark
)

private val LightNeumorphicColors = RedHopeNeumorphicColors(
    highlight = NeumorphicHighlightLight,
    shadow = NeumorphicShadowLight,
    insetBackground = SurfaceVariantLight
)

private val DarkNeumorphicColors = RedHopeNeumorphicColors(
    highlight = NeumorphicHighlightDark,
    shadow = NeumorphicShadowDark,
    insetBackground = BackgroundDark
)

val LocalRedHopeStatusColors = staticCompositionLocalOf { LightStatusColors }
val LocalRedHopeNeumorphicColors = staticCompositionLocalOf { LightNeumorphicColors }

private val DarkColorScheme = darkColorScheme(
    primary = GreenPrimaryDark,
    onPrimary = GreenOnPrimaryDark,
    primaryContainer = GreenPrimaryContainerDark,
    onPrimaryContainer = GreenOnContainerDark,
    secondary = SageSecondaryDark,
    onSecondary = GreenOnPrimaryDark,
    secondaryContainer = SurfaceVariantDark,
    onSecondaryContainer = TextPrimaryDark,
    tertiary = EmergencyRedDark,
    onTertiary = TextPrimaryDark,
    background = BackgroundDark,
    onBackground = TextPrimaryDark,
    surface = SurfaceDark,
    onSurface = TextPrimaryDark,
    surfaceVariant = SurfaceVariantDark,
    onSurfaceVariant = TextSecondaryDark,
    outline = OutlineDark,
    outlineVariant = OutlineSubtleDark,
    error = EmergencyRedDark,
    onError = TextPrimaryDark,
    errorContainer = EmergencyRedContainerDark,
    onErrorContainer = EmergencyRedOnContainerDark
)

private val LightColorScheme = lightColorScheme(
    primary = GreenPrimary,
    onPrimary = SurfaceLight,
    primaryContainer = GreenPrimaryContainer,
    onPrimaryContainer = GreenDeep,
    secondary = SageSecondary,
    onSecondary = TextPrimaryLight,
    secondaryContainer = SageSecondaryContainer,
    onSecondaryContainer = TextPrimaryLight,
    tertiary = EmergencyRed,
    onTertiary = SurfaceLight,
    background = BackgroundLight,
    onBackground = TextPrimaryLight,
    surface = SurfaceLight,
    onSurface = TextPrimaryLight,
    surfaceVariant = SurfaceVariantLight,
    onSurfaceVariant = TextSecondaryLight,
    outline = OutlineLight,
    outlineVariant = OutlineSubtleLight,
    error = EmergencyRed,
    onError = SurfaceLight,
    errorContainer = EmergencyRedContainer,
    onErrorContainer = EmergencyRedOnContainer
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
    val neumorphicColors = if (darkTheme) DarkNeumorphicColors else LightNeumorphicColors

    CompositionLocalProvider(
        LocalRedHopeStatusColors provides statusColors,
        LocalRedHopeNeumorphicColors provides neumorphicColors
    ) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = Typography,
            shapes = RedHopeShapes,
            content = content
        )
    }
}
