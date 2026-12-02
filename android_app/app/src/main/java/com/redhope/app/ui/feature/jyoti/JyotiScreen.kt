package com.redhope.app.ui.feature.jyoti

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Send
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.redhope.app.domain.jyoti.JyotiKnowledgeBase
import com.redhope.app.domain.model.CampRecommendation
import com.redhope.app.domain.model.ContextualInsight
import com.redhope.app.domain.model.ExtractedBloodRequest
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.JyotiMessage
import com.redhope.app.domain.model.JyotiNavigationTarget
import com.redhope.app.domain.model.Organization
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.RedHopeShapes
import com.redhope.app.ui.theme.RedHopeSpacing
import com.redhope.app.ui.theme.RedHopeStroke

@Composable
fun JyotiScreen(
    state: JyotiUiState,
    onBack: () -> Unit,
    onLanguageSelected: (JyotiLanguage) -> Unit,
    onInputChange: (String) -> Unit,
    onSendMessage: () -> Unit,
    onQuickPromptClick: (String) -> Unit,
    onClearChat: () -> Unit,
    onNavigate: (JyotiNavigationTarget) -> Unit,
    modifier: Modifier = Modifier
) {
    val listState = rememberLazyListState()
    LaunchedEffect(state.messages.size) {
        if (state.messages.isNotEmpty()) {
            listState.animateScrollToItem(state.messages.lastIndex)
        }
    }

    Column(modifier = modifier.fillMaxSize()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = RedHopeSpacing.sm, vertical = RedHopeSpacing.sm),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f)
            ) {
                IconButton(onClick = onBack) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                        contentDescription = "Back"
                    )
                }
                Column {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.AutoAwesome,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = "Jyoti AI Assistant",
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.onBackground
                        )
                    }
                    Text(
                        text = "Multilingual blood & navigation assistant",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
            RedHopeTextButton(text = "Clear", onClick = onClearChat)
        }
        RedHopeDivider()

        LazyRow(
            contentPadding = PaddingValues(horizontal = RedHopeSpacing.md, vertical = RedHopeSpacing.sm),
            horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
        ) {
            items(JyotiLanguage.entries, key = { it.code }) { lang ->
                RedHopeSelectableChip(
                    label = lang.nativeName,
                    selected = state.language == lang,
                    onClick = { onLanguageSelected(lang) }
                )
            }
        }
        RedHopeDivider()

        if (state.errorMessage != null) {
            RedHopeErrorBanner(
                message = state.errorMessage,
                modifier = Modifier.padding(horizontal = RedHopeSpacing.md, vertical = RedHopeSpacing.sm)
            )
        }

        LazyColumn(
            state = listState,
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            contentPadding = PaddingValues(RedHopeSpacing.md),
            verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
        ) {
            if (state.contextualInsights.isNotEmpty()) {
                item(key = "contextual_insights") {
                    ContextualInsightsStrip(
                        insights = state.contextualInsights,
                        onNavigate = onNavigate
                    )
                }
            }

            items(state.messages, key = { it.id }) { message ->
                JyotiMessageItem(
                    message = message,
                    onNavigate = onNavigate
                )
            }
        }

        RedHopeDivider()
        LazyRow(
            contentPadding = PaddingValues(horizontal = RedHopeSpacing.md, vertical = RedHopeSpacing.sm),
            horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
        ) {
            items(state.quickPrompts, key = { it }) { prompt ->
                RedHopeSelectableChip(
                    label = prompt,
                    selected = false,
                    onClick = { onQuickPromptClick(prompt) }
                )
            }
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = RedHopeSpacing.md, vertical = RedHopeSpacing.sm),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
        ) {
            RedHopeTextField(
                value = state.inputText,
                onValueChange = onInputChange,
                label = "Ask Jyoti",
                placeholder = "e.g. Find O- blood in Bengaluru...",
                modifier = Modifier.weight(1f)
            )
            IconButton(
                onClick = onSendMessage,
                enabled = state.inputText.isNotBlank() && !state.isProcessing
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Outlined.Send,
                    contentDescription = "Send",
                    tint = if (state.inputText.isNotBlank() && !state.isProcessing) {
                        MaterialTheme.colorScheme.primary
                    } else {
                        MaterialTheme.colorScheme.onSurfaceVariant
                    }
                )
            }
        }
    }
}

@Composable
private fun ContextualInsightsStrip(
    insights: List<ContextualInsight>,
    onNavigate: (JyotiNavigationTarget) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)) {
        insights.take(2).forEach { insight ->
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        RedHopeStatusBadge(text = insight.title, tone = BadgeTone.INFO)
                        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                        Text(
                            text = insight.message,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                    }
                    Spacer(modifier = Modifier.width(RedHopeSpacing.sm))
                    RedHopeTextButton(
                        text = insight.actionLabel,
                        onClick = { onNavigate(insight.target) }
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun JyotiMessageItem(
    message: JyotiMessage,
    onNavigate: (JyotiNavigationTarget) -> Unit
) {
    val containerColor = if (message.isFromUser) {
        MaterialTheme.colorScheme.primaryContainer
    } else {
        MaterialTheme.colorScheme.surface
    }
    val borderColor = if (message.isFromUser) {
        MaterialTheme.colorScheme.primary
    } else {
        MaterialTheme.colorScheme.outlineVariant
    }

    Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = if (message.isFromUser) Alignment.End else Alignment.Start
    ) {
        Surface(
            modifier = Modifier.fillMaxWidth(if (message.isFromUser) 0.85f else 1f),
            shape = RedHopeShapes.medium,
            color = containerColor,
            tonalElevation = 0.dp,
            shadowElevation = 0.dp,
            border = BorderStroke(RedHopeStroke.hairline, borderColor)
        ) {
            Column(
                modifier = Modifier.padding(RedHopeSpacing.md),
                verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (message.isFromUser) "You" else "Jyoti AI",
                        style = MaterialTheme.typography.labelMedium,
                        color = if (message.isFromUser) {
                            MaterialTheme.colorScheme.onPrimaryContainer
                        } else {
                            MaterialTheme.colorScheme.primary
                        }
                    )
                    Text(
                        text = message.timestampLabel,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }

                Text(
                    text = message.text,
                    style = MaterialTheme.typography.bodyMedium,
                    color = if (message.isFromUser) {
                        MaterialTheme.colorScheme.onPrimaryContainer
                    } else {
                        MaterialTheme.colorScheme.onSurface
                    }
                )

                message.extractedRequest?.let { extracted ->
                    ExtractedRequestPreviewCard(
                        extracted = extracted,
                        onOpenPrefilled = { onNavigate(JyotiNavigationTarget.CreateRequest(extracted)) }
                    )
                }

                if (message.matchedOrganizations.isNotEmpty()) {
                    MatchedOrganizationsList(
                        organizations = message.matchedOrganizations,
                        onNavigate = onNavigate
                    )
                }

                if (message.recommendedCamps.isNotEmpty()) {
                    RecommendedCampsList(
                        camps = message.recommendedCamps,
                        onNavigate = onNavigate
                    )
                }

                if (message.actions.isNotEmpty()) {
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                    ) {
                        message.actions.forEach { action ->
                            RedHopeOutlinedButton(
                                text = action.label,
                                onClick = { onNavigate(action.target) }
                            )
                        }
                    }
                }

                if (message.isDisclaimerVisible) {
                    RedHopeDivider()
                    Text(
                        text = JyotiKnowledgeBase.disclaimer(message.language),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}

@Composable
private fun ExtractedRequestPreviewCard(
    extracted: ExtractedBloodRequest,
    onOpenPrefilled: () -> Unit
) {
    RedHopeCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            RedHopeStatusBadge(text = "Extracted Request", tone = BadgeTone.WARNING)
            extracted.bloodGroup?.let { group ->
                RedHopeStatusBadge(text = group.label, tone = BadgeTone.PRIMARY)
            }
        }
        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        Text(
            text = extracted.confidenceSummary,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurface
        )
        if (extracted.patientName.isNotBlank()) {
            Text(
                text = "Patient: ${extracted.patientName}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        if (extracted.hospitalName.isNotBlank()) {
            Text(
                text = "Hospital: ${extracted.hospitalName}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        RedHopePrimaryButton(
            text = "Open Pre-filled Request",
            onClick = onOpenPrefilled,
            modifier = Modifier.fillMaxWidth()
        )
    }
}

@Composable
private fun MatchedOrganizationsList(
    organizations: List<Organization>,
    onNavigate: (JyotiNavigationTarget) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
        organizations.forEach { org ->
            RedHopeCard(
                onClick = { onNavigate(JyotiNavigationTarget.Search(locationQuery = org.city)) },
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = org.name,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = "${org.city}, ${org.state} • ${org.availableGroupsCount()} groups available",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    if (org.isVerified) {
                        RedHopeStatusBadge(text = "Verified", tone = BadgeTone.SUCCESS)
                    }
                }
            }
        }
    }
}

@Composable
private fun RecommendedCampsList(
    camps: List<CampRecommendation>,
    onNavigate: (JyotiNavigationTarget) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
        camps.forEach { rec ->
            RedHopeCard(
                onClick = { onNavigate(JyotiNavigationTarget.Community(rec.camp.city)) },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = rec.camp.title,
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Text(
                    text = "${rec.camp.dateLabel} • ${rec.camp.city}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                RedHopeStatusBadge(text = rec.reason, tone = BadgeTone.INFO)
            }
        }
    }
}
