package com.redhope.app.ui.feature.profile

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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.EcosystemPreferences
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.BloodGroupSelector
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSectionHeader
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.RedHopeSpacing

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProfileScreen(
    state: ProfileUiState,
    onFullNameChange: (String) -> Unit,
    onPhoneChange: (String) -> Unit,
    onCityChange: (String) -> Unit,
    onStateChange: (String) -> Unit,
    onAddressChange: (String) -> Unit,
    onBloodGroupChange: (BloodGroup?) -> Unit,
    onAvailableToggle: (Boolean) -> Unit,
    onLastDonationDateChange: (String) -> Unit,
    onMedicalNotesChange: (String) -> Unit,
    onSaveProfile: () -> Unit,
    onSaveDonorInfo: () -> Unit,
    onOpenDonorHistory: () -> Unit,
    onLogout: () -> Unit,
    ecosystemPreferences: EcosystemPreferences = EcosystemPreferences(),
    onRuralModeToggle: (Boolean) -> Unit = {},
    onHighContrastToggle: (Boolean) -> Unit = {},
    onPreferredLanguageChange: (JyotiLanguage) -> Unit = {},
    onOpenEcosystemPartners: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = "Profile & Donor",
                subtitle = state.user?.email ?: ""
            )
        }

        if (state.errorMessage != null) {
            item {
                RedHopeErrorBanner(message = state.errorMessage)
            }
        }

        if (state.feedbackMessage != null) {
            item {
                RedHopeCard(
                    modifier = Modifier.fillMaxWidth(),
                    borderColor = MaterialTheme.colorScheme.primary
                ) {
                    Text(
                        text = state.feedbackMessage,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }

        item {
            RedHopeSectionHeader(title = "Personal Details")
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                RedHopeTextField(
                    value = state.fullName,
                    onValueChange = onFullNameChange,
                    label = "Full Name",
                    errorMessage = state.fullNameError
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopeTextField(
                    value = state.phone,
                    onValueChange = onPhoneChange,
                    label = "Phone Number",
                    errorMessage = state.phoneError,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone)
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopeTextField(
                    value = state.city,
                    onValueChange = onCityChange,
                    label = "City",
                    errorMessage = state.cityError
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopeTextField(
                    value = state.state,
                    onValueChange = onStateChange,
                    label = "State"
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopeTextField(
                    value = state.address,
                    onValueChange = onAddressChange,
                    label = "Address"
                )

                Spacer(modifier = Modifier.height(RedHopeSpacing.lg))
                RedHopePrimaryButton(
                    text = "Save Profile",
                    onClick = onSaveProfile,
                    enabled = !state.isSaving,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            RedHopeSectionHeader(title = "Donor Registration")
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (state.isDonorRegistered) "Registered Donor" else "Become a Donor",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = "Manage your blood group and donation readiness.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    RedHopeStatusBadge(
                        text = if (state.isDonorRegistered) "Active" else "Not Registered",
                        tone = if (state.isDonorRegistered) BadgeTone.SUCCESS else BadgeTone.NEUTRAL
                    )
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                Text(
                    text = "Donor Blood Group",
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                BloodGroupSelector(
                    selectedBloodGroup = state.bloodGroup,
                    onSelect = onBloodGroupChange
                )
                if (state.donorBloodGroupError != null) {
                    Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                    Text(
                        text = state.donorBloodGroupError,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.error
                    )
                }

                if (state.isDonorRegistered) {
                    Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "Available to donate",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Switch(
                            checked = state.isAvailableToDonate,
                            onCheckedChange = onAvailableToggle
                        )
                    }
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopeTextField(
                    value = state.lastDonationDate,
                    onValueChange = onLastDonationDateChange,
                    label = "Last Donation Date (Optional)",
                    placeholder = "YYYY-MM-DD"
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopeTextField(
                    value = state.medicalNotes,
                    onValueChange = onMedicalNotesChange,
                    label = "Donor Notes (Optional)",
                    placeholder = "e.g. Available on weekends",
                    singleLine = false,
                    minLines = 2
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.lg))

                RedHopePrimaryButton(
                    text = if (state.isDonorRegistered) "Update Donor Info" else "Register as Donor",
                    onClick = onSaveDonorInfo,
                    enabled = !state.isSaving,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = "Donation History & Milestones",
                    style = MaterialTheme.typography.titleMedium
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                Text(
                    text = "View past donations, 56-day eligibility status, reminders, and donor recognition badges.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopeOutlinedButton(
                    text = "Open Donor Hub",
                    onClick = onOpenDonorHistory,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            RedHopeSectionHeader(title = "Accessibility & Regional Settings")
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Rural / Low-Bandwidth Mode",
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Text(
                            text = "Prioritize rural outreach & compact offline-friendly views",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(
                        checked = ecosystemPreferences.ruralLowBandwidthMode,
                        onCheckedChange = onRuralModeToggle
                    )
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "High-Contrast Accessibility",
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Text(
                            text = "Emphasize clear borders & labels for readability",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(
                        checked = ecosystemPreferences.highContrastAccessibility,
                        onCheckedChange = onHighContrastToggle
                    )
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                Text(
                    text = "Regional Language",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                    verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                ) {
                    JyotiLanguage.entries.forEach { lang ->
                        RedHopeSelectableChip(
                            label = lang.nativeName,
                            selected = ecosystemPreferences.preferredLanguage == lang,
                            onClick = { onPreferredLanguageChange(lang) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopeOutlinedButton(
                    text = "Ecosystem Partners & Community Feedback",
                    onClick = onOpenEcosystemPartners,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            RedHopeOutlinedButton(
                text = "Sign Out",
                onClick = onLogout,
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))
        }
    }
}
