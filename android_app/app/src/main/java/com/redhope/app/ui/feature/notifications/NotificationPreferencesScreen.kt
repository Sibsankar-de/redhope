package com.redhope.app.ui.feature.notifications

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.redhope.app.domain.model.NotificationPreferences
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSectionHeader
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.theme.RedHopeSpacing

@Composable
fun NotificationPreferencesScreen(
    preferences: NotificationPreferences,
    onUpdatePreferences: (NotificationPreferences) -> Unit,
    onBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = "Notification Preferences",
                subtitle = "Control donor alerts, radius & reminders",
                trailingAction = {
                    RedHopeTextButton(text = "Done", onClick = onBack)
                }
            )
        }

        item {
            RedHopeSectionHeader(title = "Donor Request Alerts")
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                PreferenceToggleRow(
                    title = "Nearby Donor Requests",
                    subtitle = "Receive alerts when someone nearby needs your blood group",
                    checked = preferences.donorRequestAlerts,
                    onCheckedChange = {
                        onUpdatePreferences(preferences.copy(donorRequestAlerts = it))
                    }
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeDivider()
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                PreferenceToggleRow(
                    title = "Request Progress Updates",
                    subtitle = "Receive updates and messages on requests you follow",
                    checked = preferences.requestUpdates,
                    onCheckedChange = {
                        onUpdatePreferences(preferences.copy(requestUpdates = it))
                    }
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeDivider()
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                PreferenceToggleRow(
                    title = "Urgent Requests Only",
                    subtitle = "Only notify for Critical and High urgency requests",
                    checked = preferences.urgentRequestsOnly,
                    onCheckedChange = {
                        onUpdatePreferences(preferences.copy(urgentRequestsOnly = it))
                    }
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeDivider()
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                Text(
                    text = "Alert Discovery Radius",
                    style = MaterialTheme.typography.titleSmall
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                ) {
                    listOf(10, 25, 50, 100).forEach { km ->
                        RedHopeSelectableChip(
                            label = "$km km",
                            selected = preferences.maxAlertRadiusKm == km,
                            onClick = {
                                onUpdatePreferences(preferences.copy(maxAlertRadiusKm = km))
                            }
                        )
                    }
                }
            }
        }

        item {
            RedHopeSectionHeader(title = "Reminders & Community")
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                PreferenceToggleRow(
                    title = "Donation Camp Reminders",
                    subtitle = "Reminders for camps you have registered for",
                    checked = preferences.campReminders,
                    onCheckedChange = {
                        onUpdatePreferences(preferences.copy(campReminders = it))
                    }
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeDivider()
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                PreferenceToggleRow(
                    title = "Donation Eligibility Reminders",
                    subtitle = "Notify when your 56-day recovery cooldown completes",
                    checked = preferences.donationEligibilityReminders,
                    onCheckedChange = {
                        onUpdatePreferences(preferences.copy(donationEligibilityReminders = it))
                    }
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeDivider()
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                PreferenceToggleRow(
                    title = "Community Campaign Updates",
                    subtitle = "Updates on regional drives and awareness campaigns",
                    checked = preferences.campaignUpdates,
                    onCheckedChange = {
                        onUpdatePreferences(preferences.copy(campaignUpdates = it))
                    }
                )
            }
        }
    }
}

@Composable
private fun PreferenceToggleRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleSmall
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange
        )
    }
}
