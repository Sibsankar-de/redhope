package com.redhope.app.ui.feature.ecosystem

import android.content.Intent
import android.net.Uri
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
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import com.redhope.app.domain.model.CommunityFeedback
import com.redhope.app.domain.model.DataFreshnessLevel
import com.redhope.app.domain.model.EcosystemPartner
import com.redhope.app.domain.model.FeedbackTargetType
import com.redhope.app.domain.model.PartnerCategory
import com.redhope.app.domain.model.VerificationTier
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeEmptyState
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSectionHeader
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.RedHopeSpacing

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun EcosystemPartnersScreen(
    uiState: EcosystemUiState,
    partners: List<EcosystemPartner>,
    feedbackList: List<CommunityFeedback>,
    onCategorySelected: (PartnerCategory?) -> Unit,
    onRegionQueryChange: (String) -> Unit,
    onToggleRuralOnly: () -> Unit,
    onFeedbackTargetTypeChange: (FeedbackTargetType) -> Unit,
    onFeedbackRatingChange: (Int) -> Unit,
    onFeedbackCommentChange: (String) -> Unit,
    onSubmitFeedback: () -> Unit,
    onBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val visiblePartners = if (uiState.ruralOnly) {
        partners.filter { it.isRuralReach }
    } else {
        partners
    }

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = "Ecosystem & Partners",
                subtitle = "Blood banks, hospitals, NGOs & govt. health portals",
                trailingAction = {
                    RedHopeTextButton(text = "Back", onClick = onBack)
                }
            )
        }

        if (uiState.errorMessage != null) {
            item {
                RedHopeErrorBanner(message = uiState.errorMessage)
            }
        }

        if (uiState.feedbackMessage != null) {
            item {
                RedHopeCard(
                    modifier = Modifier.fillMaxWidth(),
                    borderColor = MaterialTheme.colorScheme.primary
                ) {
                    Text(
                        text = uiState.feedbackMessage,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }

        item {
            RedHopeTextField(
                value = uiState.regionQuery,
                onValueChange = onRegionQueryChange,
                label = "Search by region, city, or partner",
                placeholder = "e.g., Karnataka, Tumakuru, e-RaktKosh"
            )
        }

        item {
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
            ) {
                RedHopeSelectableChip(
                    label = "All Partners",
                    selected = uiState.selectedCategory == null,
                    onClick = { onCategorySelected(null) }
                )
                PartnerCategory.entries.forEach { category ->
                    RedHopeSelectableChip(
                        label = category.displayName,
                        selected = uiState.selectedCategory == category,
                        onClick = { onCategorySelected(category) }
                    )
                }
                RedHopeSelectableChip(
                    label = "Rural Reach Only",
                    selected = uiState.ruralOnly,
                    onClick = onToggleRuralOnly
                )
            }
        }

        item {
            RedHopeSectionHeader(title = "Authorized Sources & Partners (${visiblePartners.size})")
        }

        if (visiblePartners.isEmpty()) {
            item {
                RedHopeEmptyState(
                    title = "No partners match filters",
                    message = "Try clearing the region search or rural filter."
                )
            }
        } else {
            items(items = visiblePartners, key = { it.id }) { partner ->
                PartnerCard(partner = partner)
            }
        }

        item {
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
            RedHopeSectionHeader(title = "Community Feedback & Trust")
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = "Target: ${uiState.feedbackTargetName}",
                    style = MaterialTheme.typography.titleSmall
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                    verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                ) {
                    FeedbackTargetType.entries.forEach { type ->
                        RedHopeSelectableChip(
                            label = type.displayName,
                            selected = uiState.feedbackTargetType == type,
                            onClick = { onFeedbackTargetTypeChange(type) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                Text(
                    text = "Reliability Rating",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                Row(horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
                    (1..5).forEach { rating ->
                        RedHopeSelectableChip(
                            label = "$rating★",
                            selected = uiState.feedbackRating == rating,
                            onClick = { onFeedbackRatingChange(rating) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeTextField(
                    value = uiState.feedbackComment,
                    onValueChange = onFeedbackCommentChange,
                    label = "Your Feedback",
                    placeholder = "Share stock accuracy, response time, or accessibility feedback",
                    singleLine = false,
                    minLines = 2
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopePrimaryButton(
                    text = if (uiState.isSubmittingFeedback) "Submitting..." else "Submit Community Feedback",
                    onClick = onSubmitFeedback,
                    enabled = !uiState.isSubmittingFeedback,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        if (feedbackList.isNotEmpty()) {
            item {
                RedHopeSectionHeader(title = "Recent Community Feedback")
            }
            items(items = feedbackList.take(5), key = { it.id }) { fb ->
                RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = fb.targetName,
                            style = MaterialTheme.typography.titleSmall,
                            modifier = Modifier.weight(1f)
                        )
                        RedHopeStatusBadge(
                            text = "${fb.rating}★ • ${fb.targetType.displayName}",
                            tone = BadgeTone.INFO
                        )
                    }
                    Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                    Text(
                        text = fb.comment,
                        style = MaterialTheme.typography.bodySmall
                    )
                    Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                    Text(
                        text = fb.submittedAtLabel,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun PartnerCard(partner: EcosystemPartner) {
    val context = LocalContext.current
    val freshnessTone = when (partner.freshnessLevel) {
        DataFreshnessLevel.LIVE -> BadgeTone.SUCCESS
        DataFreshnessLevel.RECENT -> BadgeTone.INFO
        DataFreshnessLevel.STALE -> BadgeTone.WARNING
    }
    val verificationTone = when (partner.verificationTier) {
        VerificationTier.GOVT_AUTHORISED -> BadgeTone.SUCCESS
        VerificationTier.VERIFIED_PARTNER -> BadgeTone.INFO
        VerificationTier.COMMUNITY_VERIFIED -> BadgeTone.NEUTRAL
        VerificationTier.PENDING -> BadgeTone.WARNING
    }

    RedHopeCard(modifier = Modifier.fillMaxWidth()) {
        Text(
            text = partner.name,
            style = MaterialTheme.typography.titleMedium
        )
        Text(
            text = "${partner.category.displayName} • ${partner.regionCoverage}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))

        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
            verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
        ) {
            RedHopeStatusBadge(text = partner.verificationTier.displayName, tone = verificationTone)
            RedHopeStatusBadge(
                text = "${partner.freshnessLevel.displayName} (${partner.freshnessMinutesAgo}m ago)",
                tone = freshnessTone
            )
            if (partner.isRuralReach) {
                RedHopeStatusBadge(text = "Rural Reach", tone = BadgeTone.INFO)
            }
            if (partner.isAuthorisedSource) {
                RedHopeStatusBadge(text = "Authorised Source", tone = BadgeTone.SUCCESS)
            }
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        Text(
            text = partner.integrationNotes,
            style = MaterialTheme.typography.bodySmall
        )
        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        RedHopeDivider()
        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "${partner.city}, ${partner.state}",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            RedHopeOutlinedButton(
                text = "Call ${partner.contactPhone}",
                onClick = {
                    val intent = Intent(Intent.ACTION_DIAL).apply {
                        data = Uri.parse("tel:${partner.contactPhone}")
                    }
                    context.startActivity(intent)
                }
            )
        }
    }
}
