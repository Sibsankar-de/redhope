package com.redhope.app.ui.feature.requests

import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.BloodGroupSelector
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.LocalAppStrings
import com.redhope.app.ui.theme.RedHopeSpacing

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CreateRequestScreen(
    state: CreateRequestFormState,
    onPatientNameChange: (String) -> Unit,
    onBloodGroupChange: (BloodGroup) -> Unit,
    onUnitsChange: (String) -> Unit,
    onHospitalNameChange: (String) -> Unit,
    onAddressChange: (String) -> Unit,
    onCityChange: (String) -> Unit,
    onStateChange: (String) -> Unit,
    onContactPhoneChange: (String) -> Unit,
    onUrgencyChange: (RequestUrgency) -> Unit,
    onNotesChange: (String) -> Unit,
    onSubmit: () -> Unit,
    onBack: () -> Unit,
    onQuickFillPromptChange: (String) -> Unit = {},
    onExtractWithJyoti: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = LocalAppStrings.current.titleNewBloodRequest,
                onBack = onBack
            )
        }

        if (state.submitError != null) {
            item {
                RedHopeErrorBanner(message = state.submitError)
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.AutoAwesome,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary
                    )
                    SectionTitle("Quick Fill with Jyoti")
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopeTextField(
                    value = state.quickFillPrompt,
                    onValueChange = onQuickFillPromptChange,
                    label = "Describe the emergency in plain words",
                    placeholder = "e.g. Urgent 2 units O- for Rahul at Apollo Hospital Bengaluru 9876543210",
                    singleLine = false,
                    minLines = 2
                )
                state.quickFillSummary?.let { summary ->
                    Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                    RedHopeStatusBadge(text = summary, tone = BadgeTone.INFO)
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopeOutlinedButton(
                    text = "Extract Details",
                    onClick = onExtractWithJyoti,
                    enabled = state.quickFillPrompt.isNotBlank(),
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                SectionTitle("Patient & Blood")
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopeTextField(
                    value = state.patientName,
                    onValueChange = onPatientNameChange,
                    label = "Patient Name",
                    errorMessage = state.patientNameError
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                FieldLabel("Required Blood Group")
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                BloodGroupSelector(
                    selectedBloodGroup = state.bloodGroup,
                    onSelect = { group -> if (group != null) onBloodGroupChange(group) }
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopeTextField(
                    value = state.unitsText,
                    onValueChange = onUnitsChange,
                    label = "Units Needed",
                    errorMessage = state.unitsError,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number)
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                FieldLabel("Urgency")
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                    verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                ) {
                    RequestUrgency.entries.forEach { urgency ->
                        RedHopeSelectableChip(
                            label = urgency.displayName,
                            selected = state.urgency == urgency,
                            onClick = { onUrgencyChange(urgency) }
                        )
                    }
                }
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                SectionTitle("Hospital & Contact")
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopeTextField(
                    value = state.hospitalName,
                    onValueChange = onHospitalNameChange,
                    label = "Hospital / Organization Name (Optional)"
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

                RedHopeTextField(
                    value = state.address,
                    onValueChange = onAddressChange,
                    label = "Street Address",
                    errorMessage = state.addressError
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
                    label = "State",
                    errorMessage = state.stateError
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

                RedHopeTextField(
                    value = state.contactPhone,
                    onValueChange = onContactPhoneChange,
                    label = "Contact Phone",
                    placeholder = "+91 98765 43210",
                    errorMessage = state.contactPhoneError,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone)
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

                RedHopeTextField(
                    value = state.notes,
                    onValueChange = onNotesChange,
                    label = "Additional Notes (Optional)",
                    singleLine = false,
                    minLines = 2
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                RedHopePrimaryButton(
                    text = if (state.isSubmitting) "Submitting..." else "Submit Emergency Request",
                    onClick = onSubmit,
                    enabled = !state.isSubmitting,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }
}

@Composable
private fun SectionTitle(text: String) {
    Text(
        text = text,
        style = MaterialTheme.typography.titleMedium,
        color = MaterialTheme.colorScheme.onSurface
    )
}

@Composable
private fun FieldLabel(text: String) {
    Text(
        text = text,
        style = MaterialTheme.typography.labelMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant
    )
}
