package com.redhope.app.ui.feature.requests

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.RequestFlagReason
import com.redhope.app.domain.model.RequestProgressUpdate
import com.redhope.app.domain.model.RequestResponder
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeProgressBar
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSectionHeader
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.RedHopeSpacing

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun RequestDetailScreen(
    request: BloodRequest,
    coordinationState: CoordinationUiState,
    onResponseStatusChange: (DonorResponseStatus) -> Unit,
    onUnitsCommittedChange: (String) -> Unit,
    onResponseMessageChange: (String) -> Unit,
    onSubmitDonorResponse: () -> Unit,
    onProgressTitleChange: (String) -> Unit,
    onProgressDescriptionChange: (String) -> Unit,
    onProgressStatusChange: (RequestStatus?) -> Unit,
    onSubmitProgressUpdate: () -> Unit,
    onFlagReasonChange: (RequestFlagReason) -> Unit = {},
    onFlagDetailsChange: (String) -> Unit = {},
    onSubmitFlagRequest: () -> Unit = {},
    onBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = "${request.bloodGroup.label} • ${request.patientName}",
                subtitle = "${request.hospitalName.ifBlank { request.address }}, ${request.city}",
                trailingAction = {
                    Row(horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
                        RedHopeTextButton(
                            text = "Share",
                            onClick = { shareBloodRequest(context, request) }
                        )
                        RedHopeTextButton(text = "Back", onClick = onBack)
                    }
                }
            )
        }

        if (coordinationState.errorMessage != null) {
            item {
                RedHopeErrorBanner(message = coordinationState.errorMessage)
            }
        }

        if (coordinationState.feedbackMessage != null) {
            item {
                RedHopeCard(
                    modifier = Modifier.fillMaxWidth(),
                    borderColor = MaterialTheme.colorScheme.primary
                ) {
                    Text(
                        text = coordinationState.feedbackMessage,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Fulfilment Tracking",
                        style = MaterialTheme.typography.titleMedium
                    )
                    RedHopeStatusBadge(
                        text = request.status.displayName,
                        tone = when (request.status) {
                            RequestStatus.FULFILLED -> BadgeTone.SUCCESS
                            RequestStatus.CANCELLED -> BadgeTone.NEUTRAL
                            RequestStatus.OPEN -> BadgeTone.WARNING
                            else -> BadgeTone.INFO
                        }
                    )
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                Row(horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
                    RedHopeStatusBadge(
                        text = if (request.isVerifiedRequest) "Hospital Verified" else request.verificationLabel,
                        tone = if (request.isVerifiedRequest) BadgeTone.SUCCESS else BadgeTone.NEUTRAL
                    )
                    if (request.reportCount > 0) {
                        RedHopeStatusBadge(
                            text = "${request.reportCount} report(s)",
                            tone = BadgeTone.WARNING
                        )
                    }
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                Text(
                    text = "${request.unitsFulfilled} of ${request.unitsNeeded} unit(s) committed/fulfilled",
                    style = MaterialTheme.typography.bodyMedium
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                RedHopeProgressBar(progress = request.fulfillmentProgress)
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeDivider()
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                Text(
                    text = "Address: ${request.address}, ${request.city}, ${request.state}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    text = "Contact: ${request.contactPhone}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                if (request.notes.isNotBlank()) {
                    Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                    Text(
                        text = "Notes: ${request.notes}",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        }

        if (request.status != RequestStatus.CANCELLED && request.status != RequestStatus.FULFILLED) {
            item {
                RedHopeSectionHeader(title = "Donor Response")
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                    ) {
                        DonorResponseStatus.entries.forEach { status ->
                            RedHopeSelectableChip(
                                label = status.displayName,
                                selected = coordinationState.responseStatus == status,
                                onClick = { onResponseStatusChange(status) }
                            )
                        }
                    }
                    if (coordinationState.responseStatus != DonorResponseStatus.DECLINED) {
                        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                        RedHopeTextField(
                            value = coordinationState.unitsCommittedText,
                            onValueChange = onUnitsCommittedChange,
                            label = "Units Committed",
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number)
                        )
                    }
                    Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                    RedHopeTextField(
                        value = coordinationState.responseMessage,
                        onValueChange = onResponseMessageChange,
                        label = "Message to Requester",
                        placeholder = "ETA, blood bank arrival time, or contact note",
                        singleLine = false
                    )
                    Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                    RedHopePrimaryButton(
                        text = if (coordinationState.isSubmitting) "Sending..." else "Submit Donor Response",
                        onClick = onSubmitDonorResponse,
                        enabled = !coordinationState.isSubmitting,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        item {
            RedHopeSectionHeader(title = "Responders (${request.responders.size})")
        }

        if (request.responders.isEmpty()) {
            item {
                RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "No donor or organization responses recorded yet.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            items(items = request.responders, key = { it.id }) { responder ->
                ResponderCard(responder = responder)
            }
        }

        item {
            RedHopeSectionHeader(title = "Progress Updates (${request.progressUpdates.size})")
        }

        if (request.progressUpdates.isEmpty()) {
            item {
                RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "No progress updates posted yet.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            items(items = request.progressUpdates, key = { it.id }) { update ->
                ProgressUpdateCard(update = update)
            }
        }

        item {
            RedHopeSectionHeader(title = "Post Progress Update")
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                RedHopeTextField(
                    value = coordinationState.progressTitle,
                    onValueChange = onProgressTitleChange,
                    label = "Update Title",
                    placeholder = "e.g., Cross-match completed"
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeTextField(
                    value = coordinationState.progressDescription,
                    onValueChange = onProgressDescriptionChange,
                    label = "Details",
                    placeholder = "Share coordination status with responders",
                    singleLine = false
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                Text(
                    text = "Optional Status Update",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                ) {
                    listOf(
                        RequestStatus.ACCEPTED,
                        RequestStatus.PARTIALLY_FULFILLED,
                        RequestStatus.FULFILLED
                    ).forEach { status ->
                        RedHopeSelectableChip(
                            label = status.displayName,
                            selected = coordinationState.progressStatus == status,
                            onClick = {
                                onProgressStatusChange(
                                    if (coordinationState.progressStatus == status) null else status
                                )
                            }
                        )
                    }
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopeOutlinedButton(
                    text = "Post Progress Update",
                    onClick = onSubmitProgressUpdate,
                    enabled = !coordinationState.isSubmitting,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            RedHopeSectionHeader(title = "Trust & Abuse Prevention")
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                if (request.isFlaggedByMe) {
                    Text(
                        text = "You have reported this request for verification review.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                } else {
                    Text(
                        text = "Report suspicious, duplicate, or already-fulfilled requests to help keep RedHope reliable.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                    ) {
                        RequestFlagReason.entries.forEach { reason ->
                            RedHopeSelectableChip(
                                label = reason.displayName,
                                selected = coordinationState.flagReason == reason,
                                onClick = { onFlagReasonChange(reason) }
                            )
                        }
                    }
                    Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                    RedHopeTextField(
                        value = coordinationState.flagDetails,
                        onValueChange = onFlagDetailsChange,
                        label = "Additional details (Optional)",
                        placeholder = "Provide context for review"
                    )
                    Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                    RedHopeOutlinedButton(
                        text = if (coordinationState.isFlagging) "Submitting Report..." else "Report / Flag Request",
                        onClick = onSubmitFlagRequest,
                        enabled = !coordinationState.isFlagging,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }
    }
}

@Composable
private fun ResponderCard(responder: RequestResponder) {
    val tone = when (responder.status) {
        DonorResponseStatus.COMPLETED -> BadgeTone.SUCCESS
        DonorResponseStatus.DECLINED -> BadgeTone.NEUTRAL
        DonorResponseStatus.ACCEPTED -> BadgeTone.INFO
    }

    RedHopeCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = responder.responderName,
                    style = MaterialTheme.typography.titleSmall
                )
                Text(
                    text = "${responder.responderType.displayName} • ${responder.unitsCommitted} unit(s) • ${responder.respondedAtLabel}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            RedHopeStatusBadge(text = responder.status.displayName, tone = tone)
        }
        if (responder.message.isNotBlank()) {
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            Text(
                text = responder.message,
                style = MaterialTheme.typography.bodySmall
            )
        }
    }
}

@Composable
private fun ProgressUpdateCard(update: RequestProgressUpdate) {
    RedHopeCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = update.title,
                style = MaterialTheme.typography.titleSmall,
                modifier = Modifier.weight(1f)
            )
            Text(
                text = update.timestampLabel,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
        Text(
            text = update.description,
            style = MaterialTheme.typography.bodySmall
        )
        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
        Text(
            text = "By ${update.authorName} • ${update.status.displayName}",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}
