package com.redhope.app.ui.feature.requests

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeEmptyState
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.theme.RedHopeSpacing

@Composable
fun RequestsScreen(
    requests: List<BloodRequest>,
    errorMessage: String?,
    onRefreshClick: () -> Unit,
    onCreateNewClick: () -> Unit,
    onCancelRequestClick: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = "Blood Requests",
                subtitle = "Create emergency requests & track responses",
                trailingAction = {
                    RedHopeTextButton(text = "Refresh", onClick = onRefreshClick)
                }
            )
        }

        if (errorMessage != null) {
            item {
                RedHopeErrorBanner(message = errorMessage)
            }
        }

        item {
            RedHopePrimaryButton(
                text = "New Emergency Blood Request",
                onClick = onCreateNewClick,
                modifier = Modifier.fillMaxWidth()
            )
        }

        if (requests.isEmpty()) {
            item {
                RedHopeEmptyState(
                    title = "No blood requests yet",
                    message = "Submit an emergency request to coordinate with nearby blood banks.",
                    actionLabel = "Create Request",
                    onActionClick = onCreateNewClick
                )
            }
        } else {
            items(
                items = requests,
                key = { it.id }
            ) { request ->
                BloodRequestCard(
                    request = request,
                    onCancelClick = { onCancelRequestClick(request.id) }
                )
            }
        }
    }
}

@Composable
private fun BloodRequestCard(
    request: BloodRequest,
    onCancelClick: () -> Unit
) {
    val isActive = request.status != RequestStatus.FULFILLED && request.status != RequestStatus.CANCELLED

    RedHopeCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                verticalAlignment = Alignment.CenterVertically
            ) {
                RedHopeStatusBadge(
                    text = request.bloodGroup.label,
                    tone = BadgeTone.PRIMARY
                )
                RedHopeStatusBadge(
                    text = request.urgency.displayName,
                    tone = request.urgency.toBadgeTone()
                )
            }

            RedHopeStatusBadge(
                text = request.status.displayName,
                tone = request.status.toBadgeTone()
            )
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.md))

        Text(
            text = "${request.patientName} • ${request.unitsNeeded} unit(s)",
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onSurface
        )
        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
        Text(
            text = listOf(request.hospitalName, request.address, request.city, request.state)
                .filter { it.isNotBlank() }
                .joinToString(", "),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Text(
            text = "Contact: ${request.contactPhone} • ${request.createdAtLabel}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        if (request.matchedOrganizationName != null) {
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
            Text(
                text = "Responded by: ${request.matchedOrganizationName}",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary
            )
        }

        if (request.notes.isNotBlank()) {
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
            Text(
                text = request.notes,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        if (request.status != RequestStatus.CANCELLED) {
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))
            RequestProgressTrack(status = request.status)
        }

        if (isActive) {
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))
            RedHopeDivider()
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
            RedHopeOutlinedButton(
                text = "Cancel Request",
                onClick = onCancelClick,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@Composable
private fun RequestProgressTrack(status: RequestStatus) {
    val activeStep = when (status) {
        RequestStatus.OPEN -> 1
        RequestStatus.ACCEPTED -> 2
        RequestStatus.PARTIALLY_FULFILLED -> 3
        RequestStatus.FULFILLED -> 4
        RequestStatus.CANCELLED -> 0
    }

    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
    ) {
        for (step in 1..4) {
            val color = if (step <= activeStep) {
                MaterialTheme.colorScheme.primary
            } else {
                MaterialTheme.colorScheme.outlineVariant
            }
            Box(
                modifier = Modifier
                    .weight(1f)
                    .height(4.dp)
                    .background(color = color, shape = MaterialTheme.shapes.extraSmall)
            )
        }
    }
}

private fun RequestUrgency.toBadgeTone(): BadgeTone = when (this) {
    RequestUrgency.CRITICAL -> BadgeTone.PRIMARY
    RequestUrgency.HIGH -> BadgeTone.WARNING
    RequestUrgency.NORMAL -> BadgeTone.NEUTRAL
}

private fun RequestStatus.toBadgeTone(): BadgeTone = when (this) {
    RequestStatus.OPEN -> BadgeTone.INFO
    RequestStatus.ACCEPTED -> BadgeTone.SUCCESS
    RequestStatus.PARTIALLY_FULFILLED -> BadgeTone.WARNING
    RequestStatus.FULFILLED -> BadgeTone.SUCCESS
    RequestStatus.CANCELLED -> BadgeTone.NEUTRAL
}
