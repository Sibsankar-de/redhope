package com.redhope.app.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Shapes
import androidx.compose.ui.unit.dp

object RedHopeSpacing {
    val xs = 4.dp
    val sm = 8.dp
    val md = 16.dp
    val lg = 24.dp
    val xl = 32.dp
}

object RedHopeStroke {
    val hairline = 1.dp
    val emphasis = 1.5.dp
}

object RedHopeElevation {
    val none = 0.dp
    val card = 1.dp
    val interactive = 2.dp
    val floating = 4.dp
}

object RedHopeNeumorphic {
    val offset = 2.dp
    val subtleOffset = 1.dp
    val pressedOffset = 0.dp
}

val RedHopeShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(24.dp)
)
