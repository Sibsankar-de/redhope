package com.redhope.app.ui.feature.notifications

import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeEmptyState
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.theme.LocalAppStrings
import com.redhope.app.ui.theme.RedHopeSpacing

@Composable
fun NotificationsScreen(
    notifications: List<AppNotification>,
    selectedCategory: NotificationCategory?,
    onSelectCategory: (NotificationCategory?) -> Unit,
    onNotificationClick: (AppNotification) -> Unit,
    onMarkAllRead: () -> Unit,
    onOpenPreferences: () -> Unit,
    onBack: () -> Unit = {},
    onScrollChanged: (Boolean) -> Unit = {},
    modifier: Modifier = Modifier
) {
    val unreadCount = notifications.count { !it.isRead }
    val filtered = if (selectedCategory == null) {
        notifications
    } else {
        notifications.filter { it.category == selectedCategory }
    }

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
                title = LocalAppStrings.current.titleAlerts,
                onBack = onBack,
                trailingAction = {
                    Row(horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
                        if (unreadCount > 0) {
                            RedHopeTextButton(
                                text = "Mark all read",
                                onClick = onMarkAllRead
                            )
                        }
                        RedHopeTextButton(
                            text = "Preferences",
                            onClick = onOpenPreferences
                        )
                    }
                }
            )
        }

        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
            ) {
                RedHopeSelectableChip(
                    label = "All",
                    selected = selectedCategory == null,
                    onClick = { onSelectCategory(null) }
                )
                listOf(
                    NotificationCategory.DONOR_REQUEST,
                    NotificationCategory.REQUEST_UPDATE,
                    NotificationCategory.CAMP_REMINDER,
                    NotificationCategory.DONATION_REMINDER
                ).forEach { category ->
                    RedHopeSelectableChip(
                        label = category.displayName,
                        selected = selectedCategory == category,
                        onClick = { onSelectCategory(category) }
                    )
                }
            }
        }

        if (filtered.isEmpty()) {
            item {
                RedHopeEmptyState(
                    title = "No notifications",
                    message = "Updates on your blood requests, donor alerts, and reminders will appear here."
                )
            }
        } else {
            items(
                items = filtered,
                key = { it.id }
            ) { notification ->
                NotificationCard(
                    notification = notification,
                    onClick = { onNotificationClick(notification) }
                )
            }
        }
    }
}

@Composable
private fun NotificationCard(
    notification: AppNotification,
    onClick: () -> Unit
) {
    val borderColor = if (notification.isRead) {
        MaterialTheme.colorScheme.outline
    } else {
        MaterialTheme.colorScheme.primary
    }

    RedHopeCard(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth(),
        borderColor = borderColor
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            RedHopeStatusBadge(
                text = notification.category.displayName,
                tone = notification.category.toBadgeTone()
            )
            Row(
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (!notification.isRead) {
                    RedHopeStatusBadge(text = "New", tone = BadgeTone.PRIMARY)
                }
                Text(
                    text = notification.timestampLabel,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        Text(
            text = notification.title,
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onSurface
        )
        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
        Text(
            text = notification.message,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}

private fun NotificationCategory.toBadgeTone(): BadgeTone = when (this) {
    NotificationCategory.DONOR_REQUEST -> BadgeTone.PRIMARY
    NotificationCategory.REQUEST_UPDATE -> BadgeTone.INFO
    NotificationCategory.AVAILABILITY_ALERT -> BadgeTone.WARNING
    NotificationCategory.CAMP_REMINDER -> BadgeTone.SUCCESS
    NotificationCategory.DONATION_REMINDER -> BadgeTone.SUCCESS
    NotificationCategory.CAMPAIGN -> BadgeTone.INFO
    NotificationCategory.SYSTEM -> BadgeTone.NEUTRAL
}
