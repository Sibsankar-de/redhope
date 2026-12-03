package com.redhope.app.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import com.redhope.app.ui.theme.RedHopeElevation
import com.redhope.app.ui.theme.RedHopeSpacing
import com.redhope.app.ui.theme.RedHopeStroke

@Composable
fun RedHopeCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    containerColor: Color = MaterialTheme.colorScheme.surface,
    borderColor: Color? = null,
    contentPadding: PaddingValues = PaddingValues(RedHopeSpacing.md),
    content: @Composable ColumnScope.() -> Unit
) {
    val colors = CardDefaults.cardColors(containerColor = containerColor)
    val border = borderColor?.let { BorderStroke(RedHopeStroke.hairline, it) }

    if (onClick != null) {
        val haptic = LocalHapticFeedback.current
        Card(
            onClick = {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onClick()
            },
            modifier = modifier,
            shape = MaterialTheme.shapes.medium,
            colors = colors,
            elevation = CardDefaults.cardElevation(
                defaultElevation = RedHopeElevation.interactive,
                pressedElevation = RedHopeElevation.card,
                focusedElevation = RedHopeElevation.interactive,
                hoveredElevation = RedHopeElevation.interactive
            ),
            border = border
        ) {
            Column(
                modifier = Modifier.padding(contentPadding),
                content = content
            )
        }
    } else {
        Card(
            modifier = modifier,
            shape = MaterialTheme.shapes.medium,
            colors = colors,
            elevation = CardDefaults.cardElevation(
                defaultElevation = RedHopeElevation.card,
                pressedElevation = RedHopeElevation.card,
                focusedElevation = RedHopeElevation.card,
                hoveredElevation = RedHopeElevation.card
            ),
            border = border
        ) {
            Column(
                modifier = Modifier.padding(contentPadding),
                content = content
            )
        }
    }
}
