package com.redhope.app.ui.feature.community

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
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.redhope.app.domain.model.CommunityCampaign
import com.redhope.app.domain.model.DonationCamp
import com.redhope.app.domain.model.RegionalInitiative
import com.redhope.app.domain.model.VolunteerRole
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeEmptyState
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeProgressBar
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.LocalAppStrings
import com.redhope.app.ui.theme.RedHopeSpacing
import java.util.Locale

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CommunityScreen(
    uiState: CommunityUiState,
    camps: List<DonationCamp>,
    campaigns: List<CommunityCampaign>,
    onTabSelected: (CommunityTab) -> Unit,
    onLocationQueryChange: (String) -> Unit,
    onRegisterCamp: (String) -> Unit,
    onCancelCamp: (String) -> Unit,
    onToggleCampReminder: (String, Boolean) -> Unit,
    onJoinCampaign: (String) -> Unit,
    onOpenDonorHub: () -> Unit,
    onBack: () -> Unit = {},
    onScrollChanged: (Boolean) -> Unit = {},
    initiatives: List<RegionalInitiative> = emptyList(),
    onToggleRuralOnly: () -> Unit = {},
    onVolunteerForInitiative: (String, VolunteerRole) -> Unit = { _, _ -> },
    onLeaveInitiativeVolunteer: (String) -> Unit = {},
    modifier: Modifier = Modifier
) {
    val filteredCamps = if (uiState.ruralOnly) camps.filter { it.isRuralOutreach } else camps
    val filteredCampaigns = if (uiState.ruralOnly) campaigns.filter { it.isRuralOutreach } else campaigns
    val filteredInitiatives = if (uiState.ruralOnly) initiatives.filter { it.isRuralOutreach } else initiatives
    val listState = rememberLazyListState()
    val isScrolled by remember {
        derivedStateOf {
            listState.firstVisibleItemIndex > 0 || listState.firstVisibleItemScrollOffset > 20
        }
    }
    LaunchedEffect(isScrolled) {
        onScrollChanged(isScrolled)
    }
    LazyColumn(
        state = listState,
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = LocalAppStrings.current.titleCommunity,
                onBack = onBack,
                trailingAction = {
                    RedHopeTextButton(text = "Donor Hub", onClick = onOpenDonorHub)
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
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
            ) {
                CommunityTab.entries.forEach { tab ->
                    RedHopeSelectableChip(
                        label = tab.label,
                        selected = uiState.activeTab == tab,
                        onClick = { onTabSelected(tab) }
                    )
                }
                RedHopeSelectableChip(
                    label = "Rural Outreach Only",
                    selected = uiState.ruralOnly,
                    onClick = onToggleRuralOnly
                )
            }
        }

        if (uiState.personalizedAwareness.isNotEmpty() && uiState.locationQuery.isBlank()) {
            item(key = "personalized_awareness") {
                RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                    Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
                        RedHopeStatusBadge(text = "Personalized Awareness", tone = BadgeTone.SUCCESS)
                        uiState.personalizedAwareness.forEach { item ->
                            Text(
                                text = item.title,
                                style = MaterialTheme.typography.titleSmall
                            )
                            Text(
                                text = item.message,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }

        item {
            RedHopeTextField(
                value = uiState.locationQuery,
                onValueChange = onLocationQueryChange,
                label = "Filter by city or title",
                placeholder = "e.g., Bengaluru, Pune"
            )
        }

        if (uiState.activeTab == CommunityTab.CAMPS) {
            if (uiState.recommendedCamps.isNotEmpty() && uiState.locationQuery.isBlank()) {
                item(key = "jyoti_camp_recommendations") {
                    RedHopeCard(
                        modifier = Modifier.fillMaxWidth(),
                        borderColor = MaterialTheme.colorScheme.primary
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
                            RedHopeStatusBadge(text = "Recommended by Jyoti", tone = BadgeTone.INFO)
                            uiState.recommendedCamps.forEach { rec ->
                                Text(
                                    text = "${rec.camp.title} — ${rec.reason}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurface
                                )
                            }
                        }
                    }
                }
            }

            if (filteredCamps.isEmpty()) {
                item {
                    RedHopeEmptyState(
                        title = "No donation camps found",
                        message = "Try clearing your city or rural filter to view all upcoming donation camps."
                    )
                }
            } else {
                items(items = filteredCamps, key = { it.id }) { camp ->
                    DonationCampCard(
                        camp = camp,
                        onRegister = { onRegisterCamp(camp.id) },
                        onCancel = { onCancelCamp(camp.id) },
                        onToggleReminder = { enabled -> onToggleCampReminder(camp.id, enabled) }
                    )
                }
            }
        } else if (uiState.activeTab == CommunityTab.CAMPAIGNS) {
            if (filteredCampaigns.isEmpty()) {
                item {
                    RedHopeEmptyState(
                        title = "No community campaigns found",
                        message = "Try clearing your city or rural filter to view active community initiatives."
                    )
                }
            } else {
                items(items = filteredCampaigns, key = { it.id }) { campaign ->
                    CampaignCard(
                        campaign = campaign,
                        onToggleJoin = { onJoinCampaign(campaign.id) }
                    )
                }
            }
        } else {
            if (filteredInitiatives.isEmpty()) {
                item {
                    RedHopeEmptyState(
                        title = "No regional initiatives found",
                        message = "Try clearing your filters to explore regional volunteer drives."
                    )
                }
            } else {
                items(items = filteredInitiatives, key = { it.id }) { initiative ->
                    RegionalInitiativeCard(
                        initiative = initiative,
                        onVolunteer = { role -> onVolunteerForInitiative(initiative.id, role) },
                        onLeave = { onLeaveInitiativeVolunteer(initiative.id) }
                    )
                }
            }
        }
    }
}

@Composable
private fun DonationCampCard(
    camp: DonationCamp,
    onRegister: () -> Unit,
    onCancel: () -> Unit,
    onToggleReminder: (Boolean) -> Unit
) {
    val capacityProgress = if (camp.capacity <= 0) 0f else (camp.registeredCount.toFloat() / camp.capacity)

    RedHopeCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = camp.title,
                    style = MaterialTheme.typography.titleMedium
                )
                Text(
                    text = camp.organizerName,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            if (camp.isRegistered) {
                RedHopeStatusBadge(text = "Registered", tone = BadgeTone.SUCCESS)
            }
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        RedHopeDivider()
        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

        Text(
            text = "${camp.dateLabel} • ${camp.timeWindow}",
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.primary
        )
        Text(
            text = "${camp.address}, ${camp.city}, ${camp.state}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        camp.distanceKm?.let { km ->
            Text(
                text = String.format(Locale.US, "%.1f km away", km),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        if (camp.description.isNotBlank()) {
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            Text(
                text = camp.description,
                style = MaterialTheme.typography.bodySmall
            )
        }

        if (camp.targetBloodGroups.isNotEmpty()) {
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            Text(
                text = "Priority groups: ${camp.targetBloodGroups.joinToString(", ") { it.label }}",
                style = MaterialTheme.typography.labelMedium
            )
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        Text(
            text = "Registrations: ${camp.registeredCount}/${camp.capacity}",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
        RedHopeProgressBar(progress = capacityProgress)

        if (camp.isRegistered) {
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Camp Reminder",
                    style = MaterialTheme.typography.bodyMedium
                )
                Switch(
                    checked = camp.reminderEnabled,
                    onCheckedChange = onToggleReminder
                )
            }
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            RedHopeOutlinedButton(
                text = "Cancel Registration",
                onClick = onCancel,
                modifier = Modifier.fillMaxWidth()
            )
        } else {
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
            RedHopePrimaryButton(
                text = "Register for Camp",
                onClick = onRegister,
                enabled = camp.registeredCount < camp.capacity,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@Composable
private fun CampaignCard(
    campaign: CommunityCampaign,
    onToggleJoin: () -> Unit
) {
    RedHopeCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = campaign.title,
                    style = MaterialTheme.typography.titleMedium
                )
                Text(
                    text = "${campaign.organizerName} • ${campaign.city}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            RedHopeStatusBadge(
                text = campaign.category.displayName,
                tone = if (campaign.isJoined) BadgeTone.SUCCESS else BadgeTone.INFO
            )
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        Text(
            text = campaign.summary,
            style = MaterialTheme.typography.bodySmall
        )
        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
        Text(
            text = "${campaign.dateRangeLabel} • ${campaign.participantsCount} participant(s)",
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        if (campaign.isJoined) {
            RedHopeOutlinedButton(
                text = "Joined Campaign",
                onClick = {},
                enabled = false,
                modifier = Modifier.fillMaxWidth()
            )
        } else {
            RedHopePrimaryButton(
                text = "Join Campaign",
                onClick = onToggleJoin,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun RegionalInitiativeCard(
    initiative: RegionalInitiative,
    onVolunteer: (VolunteerRole) -> Unit,
    onLeave: () -> Unit
) {
    RedHopeCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = initiative.title,
                    style = MaterialTheme.typography.titleMedium
                )
                Text(
                    text = "${initiative.regionLabel} • ${initiative.partnerOrganizationName}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            if (initiative.isRuralOutreach) {
                RedHopeStatusBadge(text = "Rural Outreach", tone = BadgeTone.INFO)
            }
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
        Text(
            text = initiative.focusArea,
            style = MaterialTheme.typography.bodySmall
        )
        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
        Text(
            text = "${initiative.volunteersCount} volunteers • Target: ${initiative.targetDonors} donors",
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        if (initiative.isVolunteering) {
            RedHopeStatusBadge(
                text = "Volunteering: ${initiative.myVolunteerRole?.displayName ?: "Active"}",
                tone = BadgeTone.SUCCESS
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
            RedHopeOutlinedButton(
                text = "Leave Volunteer Team",
                onClick = onLeave,
                modifier = Modifier.fillMaxWidth()
            )
        } else {
            Text(
                text = "Select volunteer role to join:",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
            ) {
                VolunteerRole.entries.forEach { role ->
                    RedHopeSelectableChip(
                        label = role.displayName,
                        selected = false,
                        onClick = { onVolunteer(role) }
                    )
                }
            }
        }
    }
}
