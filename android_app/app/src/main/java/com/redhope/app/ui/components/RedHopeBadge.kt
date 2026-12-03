package com.redhope.app.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import com.redhope.app.ui.theme.LocalRedHopeStatusColors
import com.redhope.app.ui.theme.RedHopeElevation
import com.redhope.app.ui.theme.RedHopeSpacing
import com.redhope.app.ui.theme.RedHopeStroke

enum class BadgeTone {
    PRIMARY,
    SUCCESS,
    WARNING,
    INFO,
    NEUTRAL
}

@Composable
fun RedHopeStatusBadge(
    text: String,
    tone: BadgeTone,
    modifier: Modifier = Modifier
) {
    val statusColors = LocalRedHopeStatusColors.current
    val (containerColor, contentColor) = when (tone) {
        BadgeTone.PRIMARY -> Pair(
            MaterialTheme.colorScheme.primaryContainer,
            MaterialTheme.colorScheme.onPrimaryContainer
        )
        BadgeTone.SUCCESS -> Pair(
            statusColors.successContainer,
            statusColors.onSuccessContainer
        )
        BadgeTone.WARNING -> Pair(
            statusColors.warningContainer,
            statusColors.onWarningContainer
        )
        BadgeTone.INFO -> Pair(
            statusColors.infoContainer,
            statusColors.onInfoContainer
        )
        BadgeTone.NEUTRAL -> Pair(
            MaterialTheme.colorScheme.surfaceVariant,
            MaterialTheme.colorScheme.onSurfaceVariant
        )
    }

    Surface(
        modifier = modifier,
        shape = MaterialTheme.shapes.extraSmall,
        color = containerColor,
        contentColor = contentColor
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.labelSmall,
            modifier = Modifier.padding(
                horizontal = RedHopeSpacing.sm,
                vertical = RedHopeSpacing.xs
            )
        )
    }
}

@Composable
fun RedHopeSelectableChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val haptic = LocalHapticFeedback.current

    val containerColor by animateColorAsState(
        targetValue = if (selected) {
            MaterialTheme.colorScheme.primary
        } else {
            MaterialTheme.colorScheme.surface
        },
        animationSpec = spring(stiffness = Spring.StiffnessMedium),
        label = "chipContainer"
    )
    val contentColor by animateColorAsState(
        targetValue = if (selected) {
            MaterialTheme.colorScheme.onPrimary
        } else {
            MaterialTheme.colorScheme.onSurface
        },
        animationSpec = spring(stiffness = Spring.StiffnessMedium),
        label = "chipContent"
    )

    Surface(
        onClick = {
            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            onClick()
        },
        modifier = modifier,
        shape = MaterialTheme.shapes.small,
        color = containerColor,
        contentColor = contentColor,
        tonalElevation = if (selected) RedHopeElevation.card else RedHopeElevation.none,
        border = if (selected) null else BorderStroke(RedHopeStroke.hairline, MaterialTheme.colorScheme.outlineVariant)
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            modifier = Modifier.padding(
                horizontal = RedHopeSpacing.md,
                vertical = 10.dp
            )
        )
    }
}
