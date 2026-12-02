package com.redhope.app.ui.feature.requests

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.RedHopeSpacing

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
    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack) {
                Icon(
                    imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                    contentDescription = "Back"
                )
            }
            Column {
                Text(
                    text = "Emergency Blood Request",
                    style = MaterialTheme.typography.titleLarge,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Text(
                    text = "Provide patient and hospital details",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        RedHopeDivider()

        if (state.submitError != null) {
            RedHopeErrorBanner(message = state.submitError)
        }

        RedHopeCard(modifier = Modifier.fillMaxWidth()) {
            Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)) {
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
                        text = "Quick Fill with Jyoti",
                        style = MaterialTheme.typography.titleSmall,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
                RedHopeTextField(
                    value = state.quickFillPrompt,
                    onValueChange = onQuickFillPromptChange,
                    label = "Describe the emergency in plain words",
                    placeholder = "e.g. Urgent 2 units O- for Rahul at Apollo Hospital Bengaluru 9876543210"
                )
                state.quickFillSummary?.let { summary ->
                    RedHopeStatusBadge(text = summary, tone = BadgeTone.INFO)
                }
                RedHopeOutlinedButton(
                    text = "Extract Details",
                    onClick = onExtractWithJyoti,
                    enabled = state.quickFillPrompt.isNotBlank(),
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        RedHopeCard(modifier = Modifier.fillMaxWidth()) {
            RedHopeTextField(
                value = state.patientName,
                onValueChange = onPatientNameChange,
                label = "Patient Name",
                errorMessage = state.patientNameError
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            Text(
                text = "Required Blood Group",
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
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

            Text(
                text = "Urgency",
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
            ) {
                RequestUrgency.entries.forEach { urgency ->
                    RedHopeSelectableChip(
                        label = urgency.displayName,
                        selected = state.urgency == urgency,
                        onClick = { onUrgencyChange(urgency) }
                    )
                }
            }
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            RedHopeTextField(
                value = state.hospitalName,
                onValueChange = onHospitalNameChange,
                label = "Hospital / Organization Name (Optional)"
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            RedHopeTextField(
                value = state.address,
                onValueChange = onAddressChange,
                label = "Street Address",
                errorMessage = state.addressError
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
                label = "State",
                errorMessage = state.stateError
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            RedHopeTextField(
                value = state.contactPhone,
                onValueChange = onContactPhoneChange,
                label = "Contact Phone",
                placeholder = "+91 98765 43210",
                errorMessage = state.contactPhoneError,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone)
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            RedHopeTextField(
                value = state.notes,
                onValueChange = onNotesChange,
                label = "Additional Notes (Optional)",
                singleLine = false,
                minLines = 3
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.lg))

            RedHopePrimaryButton(
                text = if (state.isSubmitting) "Submitting..." else "Submit Emergency Request",
                onClick = onSubmit,
                enabled = !state.isSubmitting,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}
