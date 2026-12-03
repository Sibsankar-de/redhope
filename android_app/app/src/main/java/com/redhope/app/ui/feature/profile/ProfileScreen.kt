package com.redhope.app.ui.feature.profile

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeEmptyState
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopeProgressBar
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSectionHeader
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.UserAvatar
import com.redhope.app.ui.theme.LocalAppStrings
import com.redhope.app.ui.theme.RedHopeSpacing

@Composable
fun ProfileScreen(
    state: ProfileUiState,
    onEditProfile: () -> Unit,
    onOpenSettings: () -> Unit = {},
    onOpenDonorHistory: () -> Unit,
    onOpenEcosystemPartners: () -> Unit,
    onLogout: () -> Unit,
    onBack: () -> Unit = {},
    onScrollChanged: (Boolean) -> Unit = {},
    modifier: Modifier = Modifier
) {
    val strings = LocalAppStrings.current
    val listState = rememberLazyListState()
    val isScrolled by remember {
        derivedStateOf {
            listState.firstVisibleItemIndex > 0 || listState.firstVisibleItemScrollOffset > 20
        }
    }
    LaunchedEffect(isScrolled) {
        onScrollChanged(isScrolled)
    }

    val summary = state.activitySummary
    val stats = summary.stats
    val rewards = summary.rewards

    LazyColumn(
        state = listState,
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = strings.titleProfile,
                onBack = onBack,
                trailingAction = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        RedHopeTextButton(text = strings.edit, onClick = onEditProfile)
                        IconButton(onClick = onOpenSettings) {
                            Icon(
                                imageVector = Icons.Outlined.Settings,
                                contentDescription = strings.titleSettings,
                                tint = MaterialTheme.colorScheme.onBackground
                            )
                        }
                    }
                }
            )
        }

        if (state.errorMessage != null) {
            item {
                RedHopeErrorBanner(message = state.errorMessage)
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
                ) {
                    UserAvatar(size = 76.dp)
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                    ) {
                        Text(
                            text = state.fullName.ifBlank { state.user?.email ?: "RedHope Member" },
                            style = MaterialTheme.typography.titleLarge,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        val locationText = listOf(state.city, state.state)
                            .filter { it.isNotBlank() }
                            .joinToString(", ")
                        if (locationText.isNotBlank()) {
                            Text(
                                text = locationText,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
                            state.bloodGroup?.let { group ->
                                RedHopeStatusBadge(text = group.label, tone = BadgeTone.PRIMARY)
                            }
                            if (state.isDonorRegistered) {
                                RedHopeStatusBadge(
                                    text = if (state.isAvailableToDonate) "Active Donor" else "Paused",
                                    tone = if (state.isAvailableToDonate) BadgeTone.SUCCESS else BadgeTone.NEUTRAL
                                )
                            } else {
                                RedHopeStatusBadge(text = "Member", tone = BadgeTone.INFO)
                            }
                        }
                    }
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopeOutlinedButton(
                    text = strings.editProfileAndSettings,
                    onClick = onEditProfile,
                    modifier = Modifier.fillMaxWidth()
                )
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
                        text = strings.rewardPoints,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    RedHopeStatusBadge(text = rewards.tier, tone = BadgeTone.PRIMARY)
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom
                ) {
                    Text(
                        text = "${rewards.totalPoints} pts",
                        style = MaterialTheme.typography.headlineLarge,
                        color = MaterialTheme.colorScheme.primary
                    )
                    Text(
                        text = if (rewards.nextTier != null) {
                            "${rewards.pointsToNextTier} pts to ${rewards.nextTier}"
                        } else {
                            "Top tier unlocked"
                        },
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                val progress = if (rewards.nextTierPoints != null && rewards.nextTierPoints > 0) {
                    rewards.totalPoints.toFloat() / rewards.nextTierPoints.toFloat()
                } else {
                    1f
                }
                RedHopeProgressBar(progress = progress)

                if (rewards.breakdown.isNotEmpty()) {
                    Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                    RedHopeDivider()
                    Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                    rewards.breakdown.forEach { item ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(26.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "${item.label} (${item.count})",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                text = "+${item.points} pts",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                    }
                } else {
                    Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                    Text(
                        text = "Donate blood, respond to urgent requests, or join camps to earn reward points.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        item {
            RedHopeSectionHeader(title = strings.impactOverview)
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                ) {
                    ProfileStatCard(
                        title = strings.bloodDonated,
                        value = "${stats.unitsDonated} units",
                        caption = "${stats.donationsCount} donation(s)",
                        modifier = Modifier.weight(1f)
                    )
                    ProfileStatCard(
                        title = strings.bloodRequests,
                        value = "${stats.requestsCreated}",
                        caption = "${stats.requestsFulfilled} fulfilled",
                        modifier = Modifier.weight(1f)
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                ) {
                    ProfileStatCard(
                        title = strings.responses,
                        value = "${stats.donorResponsesCount}",
                        caption = "Urgent replies",
                        modifier = Modifier.weight(1f)
                    )
                    ProfileStatCard(
                        title = strings.community,
                        value = "${stats.campsRegistered + stats.campaignsJoined}",
                        caption = "${stats.campsRegistered} camps • ${stats.campaignsJoined} drives",
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        item {
            RedHopeSectionHeader(title = strings.recentActivity)
        }

        if (summary.recentActivities.isEmpty()) {
            item {
                RedHopeEmptyState(
                    title = "No recent activity yet",
                    message = "Your donations, requests, responses, and camp participation will appear here."
                )
            }
        } else {
            items(items = summary.recentActivities, key = { it.id }) { activity ->
                RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = activity.title,
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            if (activity.subtitle.isNotBlank()) {
                                Text(
                                    text = activity.subtitle,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                        if (activity.pointsEarned > 0) {
                            RedHopeStatusBadge(
                                text = "+${activity.pointsEarned} pts",
                                tone = BadgeTone.SUCCESS
                            )
                        }
                    }
                }
            }
        }

        item {
            RedHopeSectionHeader(title = strings.shortcuts)
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)) {
                RedHopeOutlinedButton(
                    text = strings.donorHistoryMilestones,
                    onClick = onOpenDonorHistory,
                    modifier = Modifier.fillMaxWidth()
                )
                RedHopeOutlinedButton(
                    text = strings.ecosystemPartners,
                    onClick = onOpenEcosystemPartners,
                    modifier = Modifier.fillMaxWidth()
                )
                RedHopeOutlinedButton(
                    text = strings.titleSettings,
                    onClick = onOpenSettings,
                    modifier = Modifier.fillMaxWidth()
                )
                RedHopeTextButton(
                    text = strings.signOut,
                    onClick = onLogout,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }
}

@Composable
private fun ProfileStatCard(
    title: String,
    value: String,
    caption: String,
    modifier: Modifier = Modifier
) {
    RedHopeCard(modifier = modifier) {
        Text(
            text = title,
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
        Text(
            text = value,
            style = MaterialTheme.typography.headlineMedium,
            color = MaterialTheme.colorScheme.onSurface
        )
        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
        Text(
            text = caption,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}
