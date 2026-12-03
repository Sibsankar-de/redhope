package com.redhope.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Soft 3D-shaded blue circular placeholder avatar representing a user.
 */
@Composable
fun UserAvatar(
    modifier: Modifier = Modifier,
    size: Dp = 72.dp
) {
    Canvas(
        modifier = modifier
            .size(size)
            .neumorphicSurface(
                cornerRadius = size / 2,
                highlightAlpha = 0.85f,
                shadowAlpha = 0.45f
            )
            .clip(CircleShape)
    ) {
        val w = this.size.width
        val h = this.size.height

        drawCircle(
            brush = Brush.linearGradient(
                colors = listOf(
                    Color(0xFF56CCF2),
                    Color(0xFF2D9CDB),
                    Color(0xFF1E6EEB)
                ),
                start = Offset(w * 0.15f, h * 0.1f),
                end = Offset(w * 0.85f, h * 0.9f)
            ),
            radius = w / 2f,
            center = Offset(w / 2f, h / 2f)
        )

        val headCenter = Offset(w * 0.5f, h * 0.365f)
        val headRadius = w * 0.185f
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(
                    Color(0xFFFFFFFF),
                    Color(0xFFF1F5F9),
                    Color(0xFFDDE5EE)
                ),
                center = Offset(headCenter.x - headRadius * 0.25f, headCenter.y - headRadius * 0.25f),
                radius = headRadius * 1.35f
            ),
            radius = headRadius,
            center = headCenter
        )

        val bodyWidth = w * 0.72f
        val bodyHeight = h * 0.56f
        val bodyTopLeft = Offset((w - bodyWidth) / 2f, h * 0.625f)
        drawOval(
            brush = Brush.radialGradient(
                colors = listOf(
                    Color(0xFFFFFFFF),
                    Color(0xFFF1F5F9),
                    Color(0xFFD5DFEA)
                ),
                center = Offset(w * 0.44f, h * 0.68f),
                radius = bodyWidth * 0.7f
            ),
            topLeft = bodyTopLeft,
            size = Size(bodyWidth, bodyHeight)
        )
    }
}
