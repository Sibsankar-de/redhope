package com.redhope.app.ui.components

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.redhope.app.ui.theme.LocalRedHopeNeumorphicColors
import com.redhope.app.ui.theme.RedHopeNeumorphic

/**
 * Applies a flat + neumorphic dual-tone surface depth effect:
 * crisp top-left highlight and soft bottom-right ambient shadow that
 * collapses smoothly when [isPressed] is true.
 */
fun Modifier.neumorphicSurface(
    cornerRadius: Dp = 12.dp,
    elevationOffset: Dp = RedHopeNeumorphic.offset,
    isPressed: Boolean = false,
    highlightAlpha: Float = 0.85f,
    shadowAlpha: Float = 0.55f
): Modifier = composed {
    val neuColors = LocalRedHopeNeumorphicColors.current
    val animatedOffset by animateDpAsState(
        targetValue = if (isPressed) RedHopeNeumorphic.pressedOffset else elevationOffset,
        animationSpec = spring(stiffness = Spring.StiffnessMediumLow),
        label = "neuOffset"
    )
    val animatedScale by animateFloatAsState(
        targetValue = if (isPressed) 0.98f else 1f,
        animationSpec = spring(stiffness = Spring.StiffnessMedium),
        label = "neuScale"
    )

    this
        .graphicsLayer {
            scaleX = animatedScale
            scaleY = animatedScale
        }
        .drawBehind {
            val offsetPx = animatedOffset.toPx()
            val radiusPx = cornerRadius.toPx()
            val corner = CornerRadius(radiusPx, radiusPx)

            drawRoundRect(
                color = neuColors.shadow.copy(alpha = shadowAlpha * 0.45f),
                topLeft = Offset(offsetPx * 1.35f, offsetPx * 1.35f),
                size = size,
                cornerRadius = corner
            )
            drawRoundRect(
                color = neuColors.shadow.copy(alpha = shadowAlpha),
                topLeft = Offset(offsetPx, offsetPx),
                size = size,
                cornerRadius = corner
            )
            drawRoundRect(
                color = neuColors.highlight.copy(alpha = highlightAlpha),
                topLeft = Offset(-offsetPx * 0.85f, -offsetPx * 0.85f),
                size = size,
                cornerRadius = corner
            )
        }
}

/**
 * Applies a subtle recessed neumorphic inner-edge treatment for tracks and inset containers.
 */
fun Modifier.neumorphicInset(
    cornerRadius: Dp = 8.dp
): Modifier = composed {
    val neuColors = LocalRedHopeNeumorphicColors.current
    this.drawWithContent {
        drawContent()
        val strokePx = 1.5.dp.toPx()
        val radiusPx = cornerRadius.toPx()
        drawRoundRect(
            color = neuColors.shadow.copy(alpha = 0.35f),
            topLeft = Offset(0.5f, 0.5f),
            size = Size(size.width - 1f, size.height - 1f),
            cornerRadius = CornerRadius(radiusPx, radiusPx),
            style = Stroke(width = strokePx)
        )
        drawRoundRect(
            color = neuColors.highlight.copy(alpha = 0.45f),
            topLeft = Offset(strokePx, strokePx),
            size = Size(size.width - strokePx, size.height - strokePx),
            cornerRadius = CornerRadius(radiusPx, radiusPx),
            style = Stroke(width = 1.dp.toPx())
        )
    }
}

@Composable
fun rememberNeumorphicShadowColor(): Color = LocalRedHopeNeumorphicColors.current.shadow
