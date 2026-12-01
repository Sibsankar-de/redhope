package com.redhope.app.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.redhope.app.ui.theme.LocalRedHopeStatusColors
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
    val (containerColor, contentColor, borderColor) = when (tone) {
        BadgeTone.PRIMARY -> Triple(
            MaterialTheme.colorScheme.primaryContainer,
            MaterialTheme.colorScheme.onPrimaryContainer,
            MaterialTheme.colorScheme.primary
        )
        BadgeTone.SUCCESS -> Triple(
            statusColors.successContainer,
            statusColors.onSuccessContainer,
            statusColors.success
        )
        BadgeTone.WARNING -> Triple(
            statusColors.warningContainer,
            statusColors.onWarningContainer,
            statusColors.warning
        )
        BadgeTone.INFO -> Triple(
            statusColors.infoContainer,
            statusColors.onInfoContainer,
            statusColors.info
        )
        BadgeTone.NEUTRAL -> Triple(
            MaterialTheme.colorScheme.surfaceVariant,
            MaterialTheme.colorScheme.onSurfaceVariant,
            MaterialTheme.colorScheme.outline
        )
    }

    Surface(
        modifier = modifier,
        shape = MaterialTheme.shapes.extraSmall,
        color = containerColor,
        contentColor = contentColor,
        border = BorderStroke(RedHopeStroke.hairline, borderColor.copy(alpha = 0.45f))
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
    val containerColor = if (selected) {
        MaterialTheme.colorScheme.primary
    } else {
        MaterialTheme.colorScheme.surface
    }
    val contentColor = if (selected) {
        MaterialTheme.colorScheme.onPrimary
    } else {
        MaterialTheme.colorScheme.onSurface
    }
    val borderColor = if (selected) {
        MaterialTheme.colorScheme.primary
    } else {
        MaterialTheme.colorScheme.outline
    }

    Surface(
        onClick = onClick,
        modifier = modifier,
        shape = MaterialTheme.shapes.small,
        color = containerColor,
        contentColor = contentColor,
        border = BorderStroke(RedHopeStroke.hairline, borderColor)
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            modifier = Modifier.padding(
                horizontal = RedHopeSpacing.md,
                vertical = RedHopeSpacing.sm
            )
        )
    }
}
