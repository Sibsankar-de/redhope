package com.redhope.app.ui.feature.donor

import android.content.Intent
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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.DonationRecord
import com.redhope.app.domain.model.DonorEligibilityStatus
import com.redhope.app.domain.model.DonorMilestone
import com.redhope.app.domain.model.DonorStats
import com.redhope.app.domain.model.ShareableDonorBadgeFormatter
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.BloodGroupSelector
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeEmptyState
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSectionHeader
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.RedHopeSpacing

@Composable
fun DonorNetworkScreen(
    stats: DonorStats,
    history: List<DonationRecord>,
    formState: LogDonationFormState,
    onDonationDateChange: (String) -> Unit,
    onOrganizationNameChange: (String) -> Unit,
    onCityChange: (String) -> Unit,
    onBloodGroupChange: (BloodGroup) -> Unit,
    onUnitsChange: (String) -> Unit,
    onCampNameChange: (String) -> Unit,
    onNotesChange: (String) -> Unit,
    onLogDonation: () -> Unit,
    onSetDonationReminder: () -> Unit,
    onBack: () -> Unit,
    donorName: String = "",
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
                title = "Donor History & Milestones",
                subtitle = "Track donations, eligibility & recognition",
                trailingAction = {
                    RedHopeTextButton(text = "Back", onClick = onBack)
                }
            )
        }

        if (formState.errorMessage != null) {
            item {
                RedHopeErrorBanner(message = formState.errorMessage)
            }
        }

        if (formState.feedbackMessage != null) {
            item {
                RedHopeCard(
                    modifier = Modifier.fillMaxWidth(),
                    borderColor = MaterialTheme.colorScheme.primary
                ) {
                    Text(
                        text = formState.feedbackMessage,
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
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Eligibility & Reminders",
                            style = MaterialTheme.typography.titleMedium
                        )
                        Text(
                            text = if (stats.eligibilityStatus == DonorEligibilityStatus.ELIGIBLE) {
                                "Ready to donate now"
                            } else {
                                "Next eligible: ${stats.nextEligibleDateLabel} (${stats.daysUntilEligible}d)"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    RedHopeStatusBadge(
                        text = stats.eligibilityStatus.displayName,
                        tone = if (stats.eligibilityStatus == DonorEligibilityStatus.ELIGIBLE) {
                            BadgeTone.SUCCESS
                        } else {
                            BadgeTone.WARNING
                        }
                    )
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopeDivider()
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text(
                            text = stats.totalDonations.toString(),
                            style = MaterialTheme.typography.headlineSmall,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = "Total Donations",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = stats.totalUnits.toString(),
                            style = MaterialTheme.typography.headlineSmall,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = "Units Donated",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopeOutlinedButton(
                    text = "Set Donation Reminder",
                    onClick = onSetDonationReminder,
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
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Verified Donor Recognition",
                            style = MaterialTheme.typography.titleMedium
                        )
                        Text(
                            text = stats.recognition.verificationSource,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    RedHopeStatusBadge(
                        text = stats.recognition.tier.displayName,
                        tone = if (stats.recognition.isVerified) BadgeTone.SUCCESS else BadgeTone.NEUTRAL
                    )
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                Text(
                    text = "Badge ID: ${stats.recognition.badgeCode} • Verified Donations: ${stats.recognition.verifiedDonationsCount}",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopeOutlinedButton(
                    text = "Share Verified Badge",
                    onClick = {
                        val shareIntent = Intent(Intent.ACTION_SEND).apply {
                            type = "text/plain"
                            putExtra(Intent.EXTRA_SUBJECT, "RedHope Verified Donor")
                            putExtra(Intent.EXTRA_TEXT, ShareableDonorBadgeFormatter.format(donorName, stats))
                        }
                        context.startActivity(Intent.createChooser(shareIntent, "Share Donor Badge"))
                    },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            RedHopeSectionHeader(title = "Milestones & Recognition")
        }

        items(items = stats.milestones, key = { it.id }) { milestone ->
            MilestoneCard(milestone = milestone)
        }

        item {
            RedHopeSectionHeader(title = "Log a Donation")
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                RedHopeTextField(
                    value = formState.donationDate,
                    onValueChange = onDonationDateChange,
                    label = "Donation Date (YYYY-MM-DD)",
                    placeholder = "2026-12-01",
                    errorMessage = formState.dateError
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeTextField(
                    value = formState.organizationName,
                    onValueChange = onOrganizationNameChange,
                    label = "Blood Bank / Hospital",
                    errorMessage = formState.organizationError
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeTextField(
                    value = formState.city,
                    onValueChange = onCityChange,
                    label = "City",
                    errorMessage = formState.cityError
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                BloodGroupSelector(
                    selectedBloodGroup = formState.bloodGroup,
                    onSelect = { it?.let(onBloodGroupChange) },
                    includeAllOption = false
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeTextField(
                    value = formState.unitsText,
                    onValueChange = onUnitsChange,
                    label = "Units Donated",
                    errorMessage = formState.unitsError,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number)
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeTextField(
                    value = formState.campName,
                    onValueChange = onCampNameChange,
                    label = "Donation Camp (Optional)"
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeTextField(
                    value = formState.notes,
                    onValueChange = onNotesChange,
                    label = "Notes (Optional)",
                    singleLine = false
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopePrimaryButton(
                    text = if (formState.isSubmitting) "Saving..." else "Log Donation",
                    onClick = onLogDonation,
                    enabled = !formState.isSubmitting,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            RedHopeSectionHeader(title = "Donation History (${history.size})")
        }

        if (history.isEmpty()) {
            item {
                RedHopeEmptyState(
                    title = "No donations logged yet",
                    message = "Log your past or recent blood donations to track eligibility and unlock milestones."
                )
            }
        } else {
            items(items = history, key = { it.id }) { record ->
                DonationRecordCard(record = record)
            }
        }
    }
}

@Composable
private fun MilestoneCard(milestone: DonorMilestone) {
    RedHopeCard(
        modifier = Modifier.fillMaxWidth(),
        borderColor = if (milestone.isUnlocked) {
            MaterialTheme.colorScheme.primary
        } else {
            MaterialTheme.colorScheme.outlineVariant
        }
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = milestone.title,
                    style = MaterialTheme.typography.titleSmall
                )
                Text(
                    text = milestone.description,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            RedHopeStatusBadge(
                text = if (milestone.isUnlocked) "${milestone.tier.displayName} • Unlocked" else "${milestone.requiredDonations} donations",
                tone = if (milestone.isUnlocked) BadgeTone.SUCCESS else BadgeTone.NEUTRAL
            )
        }
    }
}

@Composable
private fun DonationRecordCard(record: DonationRecord) {
    RedHopeCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = record.organizationName,
                    style = MaterialTheme.typography.titleSmall
                )
                Text(
                    text = "${record.city} • ${record.donationDate}",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            RedHopeStatusBadge(
                text = "${record.bloodGroup.label} • ${record.unitsDonated}u",
                tone = BadgeTone.INFO
            )
        }
        record.campName?.let { camp ->
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            Text(
                text = "Camp: $camp",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary
            )
        }
        if (record.notes.isNotBlank()) {
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            Text(
                text = record.notes,
                style = MaterialTheme.typography.bodySmall
            )
        }
    }
}
