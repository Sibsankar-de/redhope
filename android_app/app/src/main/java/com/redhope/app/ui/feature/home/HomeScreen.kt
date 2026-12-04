package com.redhope.app.ui.feature.home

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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Bloodtype
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.Handshake
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.VolunteerActivism
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.redhope.app.domain.model.CommunityCampaign
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.JyotiAiLogo
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeEmptyState
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeProgressBar
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSectionHeader
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.theme.LocalAppStrings
import com.redhope.app.ui.theme.RedHopeSpacing

private data class HomeServiceItem(
    val title: String,
    val subtitle: String,
    val icon: ImageVector? = null,
    val isJyoti: Boolean = false,
    val onClick: () -> Unit
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    campaigns: List<CommunityCampaign>,
    unreadAlertsCount: Int = 0,
    isRefreshing: Boolean = false,
    onRefresh: () -> Unit = {},
    onJoinCampaign: (String) -> Unit,
    onOpenSearch: () -> Unit,
    onOpenRequests: () -> Unit,
    onOpenAlerts: () -> Unit = {},
    onOpenDonorHub: () -> Unit,
    onOpenCommunity: () -> Unit,
    onOpenPartners: () -> Unit,
    onOpenJyoti: () -> Unit,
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

    val services = remember(
        strings,
        onOpenSearch,
        onOpenRequests,
        onOpenDonorHub,
        onOpenCommunity,
        onOpenPartners,
        onOpenJyoti
    ) {
        listOf(
            HomeServiceItem(
                title = strings.serviceFindBlood,
                subtitle = strings.serviceFindBloodSub,
                icon = Icons.Outlined.Search,
                onClick = onOpenSearch
            ),
            HomeServiceItem(
                title = strings.serviceRequests,
                subtitle = strings.serviceRequestsSub,
                icon = Icons.Outlined.Bloodtype,
                onClick = onOpenRequests
            ),
            HomeServiceItem(
                title = strings.serviceDonorHub,
                subtitle = strings.serviceDonorHubSub,
                icon = Icons.Outlined.VolunteerActivism,
                onClick = onOpenDonorHub
            ),
            HomeServiceItem(
                title = strings.serviceCamps,
                subtitle = strings.serviceCampsSub,
                icon = Icons.Outlined.Groups,
                onClick = onOpenCommunity
            ),
            HomeServiceItem(
                title = strings.servicePartners,
                subtitle = strings.servicePartnersSub,
                icon = Icons.Outlined.Handshake,
                onClick = onOpenPartners
            ),
            HomeServiceItem(
                title = "Jyoti AI",
                subtitle = strings.serviceJyotiSub,
                isJyoti = true,
                onClick = onOpenJyoti
            )
        )
    }

    PullToRefreshBox(
        isRefreshing = isRefreshing,
        onRefresh = onRefresh,
        modifier = modifier.fillMaxSize()
    ) {
        LazyColumn(
            state = listState,
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(RedHopeSpacing.md),
            verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
        ) {
        item {
            RedHopeScreenHeader(
                title = "RedHope",
                showLogo = true,
                trailingAction = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(onClick = onOpenSearch) {
                            Icon(
                                imageVector = Icons.Outlined.Search,
                                contentDescription = "Search blood",
                                tint = MaterialTheme.colorScheme.onBackground
                            )
                        }
                        IconButton(onClick = onOpenAlerts) {
                            if (unreadAlertsCount > 0) {
                                BadgedBox(
                                    badge = {
                                        Badge(containerColor = MaterialTheme.colorScheme.error) {
                                            Text(text = unreadAlertsCount.toString())
                                        }
                                    }
                                ) {
                                    Icon(
                                        imageVector = Icons.Outlined.Notifications,
                                        contentDescription = "Alerts",
                                        tint = MaterialTheme.colorScheme.onBackground
                                    )
                                }
                            } else {
                                Icon(
                                    imageVector = Icons.Outlined.Notifications,
                                    contentDescription = "Alerts",
                                    tint = MaterialTheme.colorScheme.onBackground
                                )
                            }
                        }
                    }
                }
            )
        }

        item {
            RedHopeCard(
                onClick = onOpenRequests,
                modifier = Modifier.fillMaxWidth(),
                containerColor = MaterialTheme.colorScheme.errorContainer
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
                ) {
                    Box(
                        modifier = Modifier
                            .size(44.dp)
                            .clip(MaterialTheme.shapes.small)
                            .background(MaterialTheme.colorScheme.error),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Bloodtype,
                            contentDescription = "Emergency Blood Requests",
                            tint = MaterialTheme.colorScheme.onError,
                            modifier = Modifier.size(24.dp)
                        )
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = strings.emergencyTitle,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onErrorContainer
                        )
                        Text(
                            text = strings.emergencySubtitle,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onErrorContainer.copy(alpha = 0.85f)
                        )
                    }
                }
            }
        }

        item {
            RedHopeSectionHeader(title = strings.services)
        }

        items(services.chunked(2)) { rowItems ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
            ) {
                rowItems.forEach { service ->
                    RedHopeCard(
                        onClick = service.onClick,
                        modifier = Modifier.weight(1f)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(38.dp)
                                    .clip(MaterialTheme.shapes.small)
                                    .background(MaterialTheme.colorScheme.primaryContainer),
                                contentAlignment = Alignment.Center
                            ) {
                                if (service.isJyoti) {
                                    JyotiAiLogo(size = 24.dp)
                                } else if (service.icon != null) {
                                    Icon(
                                        imageVector = service.icon,
                                        contentDescription = service.title,
                                        tint = MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = service.title,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.onSurface
                                )
                                Text(
                                    text = service.subtitle,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
                if (rowItems.size == 1) {
                    Spacer(modifier = Modifier.weight(1f))
                }
            }
        }

        item {
            RedHopeSectionHeader(
                title = strings.campaigns,
                actionLabel = strings.seeAll,
                onActionClick = onOpenCommunity
            )
        }

        if (campaigns.isEmpty()) {
            item {
                RedHopeEmptyState(
                    title = "No active campaigns",
                    message = "Explore community camps and drives to participate.",
                    actionLabel = "Open Community",
                    onActionClick = onOpenCommunity
                )
            }
        } else {
            items(items = campaigns, key = { it.id }) { campaign ->
                RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = campaign.title,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.weight(1f)
                        )
                        RedHopeStatusBadge(
                            text = campaign.category.displayName,
                            tone = if (campaign.isJoined) BadgeTone.SUCCESS else BadgeTone.INFO
                        )
                    }
                    Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                    Text(
                        text = campaign.summary,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "${campaign.participantsCount} participants • ${campaign.city}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                text = campaign.dateRangeLabel,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        if (campaign.isJoined) {
                            RedHopeOutlinedButton(
                                text = strings.joined,
                                onClick = {},
                                enabled = false
                            )
                        } else {
                            RedHopePrimaryButton(
                                text = strings.join,
                                onClick = { onJoinCampaign(campaign.id) }
                            )
                        }
                    }
                }
            }
        }
    }
    }
}
