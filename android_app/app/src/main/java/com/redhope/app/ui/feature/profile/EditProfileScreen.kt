package com.redhope.app.ui.feature.profile

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.ui.unit.dp
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.EcosystemPreferences
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.ui.components.BloodGroupSelector
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.components.UserAvatar
import com.redhope.app.ui.theme.LocalAppStrings
import com.redhope.app.ui.theme.RedHopeSpacing

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun EditProfileScreen(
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
    onBack: () -> Unit,
    ecosystemPreferences: EcosystemPreferences = EcosystemPreferences(),
    onRuralModeToggle: (Boolean) -> Unit = {},
    onHighContrastToggle: (Boolean) -> Unit = {},
    onPreferredLanguageChange: (JyotiLanguage) -> Unit = {},
    modifier: Modifier = Modifier
) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = LocalAppStrings.current.titleEditProfile,
                onBack = onBack
            )
        }

        item {
            Box(
                modifier = Modifier.fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                ) {
                    UserAvatar(size = 76.dp)
                    Text(
                        text = state.user?.email ?: "",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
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
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = "Personal Details",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopeTextField(
                    value = state.fullName,
                    onValueChange = onFullNameChange,
                    label = "Full Name",
                    errorMessage = state.fullNameError
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

                RedHopeTextField(
                    value = state.phone,
                    onValueChange = onPhoneChange,
                    label = "Phone Number",
                    errorMessage = state.phoneError,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone)
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

                RedHopeTextField(
                    value = state.city,
                    onValueChange = onCityChange,
                    label = "City",
                    errorMessage = state.cityError
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

                RedHopeTextField(
                    value = state.state,
                    onValueChange = onStateChange,
                    label = "State"
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

                RedHopeTextField(
                    value = state.address,
                    onValueChange = onAddressChange,
                    label = "Address"
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopePrimaryButton(
                    text = if (state.isSaving) "Saving..." else "Save Profile",
                    onClick = onSaveProfile,
                    enabled = !state.isSaving,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = "Donor Settings",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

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

                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Available for urgent requests",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Switch(
                        checked = state.isAvailableToDonate,
                        onCheckedChange = onAvailableToggle
                    )
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeTextField(
                    value = state.lastDonationDate,
                    onValueChange = onLastDonationDateChange,
                    label = "Last Donation Date (Optional)",
                    placeholder = "YYYY-MM-DD"
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                RedHopeTextField(
                    value = state.medicalNotes,
                    onValueChange = onMedicalNotesChange,
                    label = "Medical Notes (Optional)",
                    singleLine = false,
                    minLines = 2
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopeOutlinedButton(
                    text = if (state.isDonorRegistered) "Save Donor Settings" else "Register as Donor",
                    onClick = onSaveDonorInfo,
                    enabled = !state.isSaving,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = "Regional & Accessibility",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                Text(
                    text = "Preferred Language",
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
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Rural low-bandwidth mode",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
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
                    Text(
                        text = "High-contrast accessibility",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Switch(
                        checked = ecosystemPreferences.highContrastAccessibility,
                        onCheckedChange = onHighContrastToggle
                    )
                }
            }
        }
    }
}
