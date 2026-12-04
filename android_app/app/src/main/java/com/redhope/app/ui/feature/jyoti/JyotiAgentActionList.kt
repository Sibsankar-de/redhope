package com.redhope.app.ui.feature.jyoti

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.HelpOutline
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.redhope.app.domain.model.JyotiActionStatus
import com.redhope.app.domain.model.JyotiAgentAction
import com.redhope.app.ui.theme.RedHopeSpacing
import java.util.Locale

private val ACTION_ICON_SIZE = 14.dp

/**
 * What Jyoti did for this reply, in muted text. Open while the reply is being
 * generated and folded once it completes; the user can toggle it after that.
 */
@Composable
fun JyotiAgentActionList(
    actions: List<JyotiAgentAction>,
    durationMillis: Long?,
    isResponding: Boolean,
    modifier: Modifier = Modifier
) {
    val isWorking = actions.any { it.status == JyotiActionStatus.RUNNING }
    var userExpanded by remember { mutableStateOf<Boolean?>(null) }
    LaunchedEffect(isResponding) {
        if (!isResponding) userExpanded = null
    }
    val expanded = userExpanded ?: isResponding
    val chevronRotation by animateFloatAsState(if (expanded) 180f else 0f, label = "chevron")
    val muted = MaterialTheme.colorScheme.onSurfaceVariant

    Column(modifier = modifier) {
        Row(
            modifier = Modifier
                .clickable(role = Role.Button) { userExpanded = !expanded }
                .padding(vertical = 2.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
        ) {
            Text(
                text = actionSummary(actions.size, isWorking, durationMillis),
                style = MaterialTheme.typography.labelMedium,
                color = muted
            )
            Icon(
                imageVector = Icons.Outlined.ExpandMore,
                contentDescription = if (expanded) "Hide actions" else "Show actions",
                tint = muted,
                modifier = Modifier
                    .size(18.dp)
                    .rotate(chevronRotation)
            )
        }

        AnimatedVisibility(visible = expanded) {
            Column(
                modifier = Modifier.padding(bottom = RedHopeSpacing.xs),
                verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
            ) {
                actions.forEach { action ->
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                    ) {
                        ActionStatusIcon(action.status)
                        Text(
                            text = actionText(action),
                            style = MaterialTheme.typography.bodySmall,
                            color = muted
                        )
                    }
                }
            }
        }
    }
}

private fun actionSummary(count: Int, isWorking: Boolean, durationMillis: Long?): String {
    if (isWorking) return "Working…"
    val label = if (count == 1) "1 action" else "$count actions"
    return durationMillis?.let { "$label · ${formatSeconds(it)}" } ?: label
}

private fun formatSeconds(millis: Long): String =
    String.format(Locale.US, "%.1fs", millis / 1000.0)

private fun actionText(action: JyotiAgentAction): String = when (action.status) {
    JyotiActionStatus.RUNNING -> "${action.label}…"
    JyotiActionStatus.NEEDS_CONFIRMATION -> "${action.label} — waiting for your confirmation"
    JyotiActionStatus.DONE, JyotiActionStatus.FAILED -> action.label
}

@Composable
private fun ActionStatusIcon(status: JyotiActionStatus) {
    when (status) {
        JyotiActionStatus.RUNNING -> CircularProgressIndicator(
            modifier = Modifier.size(ACTION_ICON_SIZE),
            strokeWidth = 1.5.dp,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        JyotiActionStatus.DONE -> StatusIcon(Icons.Outlined.CheckCircle, "Done")
        JyotiActionStatus.FAILED -> StatusIcon(Icons.Outlined.ErrorOutline, "Failed")
        JyotiActionStatus.NEEDS_CONFIRMATION ->
            StatusIcon(Icons.AutoMirrored.Outlined.HelpOutline, "Needs confirmation")
    }
}

@Composable
private fun StatusIcon(icon: ImageVector, description: String) {
    Icon(
        imageVector = icon,
        contentDescription = description,
        tint = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.size(ACTION_ICON_SIZE)
    )
}
