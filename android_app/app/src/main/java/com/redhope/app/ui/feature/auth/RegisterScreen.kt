package com.redhope.app.ui.feature.auth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.ui.components.BloodGroupSelector
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.RedHopeSpacing

@Composable
fun RegisterScreen(
    state: RegisterFormState,
    onNameChange: (String) -> Unit,
    onEmailChange: (String) -> Unit,
    onPhoneChange: (String) -> Unit,
    onCityChange: (String) -> Unit,
    onStateChange: (String) -> Unit,
    onBloodGroupChange: (BloodGroup?) -> Unit,
    onPasswordChange: (String) -> Unit,
    onSubmit: () -> Unit,
    onNavigateToLogin: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(RedHopeSpacing.lg),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        RedHopeScreenHeader(
            title = "Create Account",
            subtitle = "Join RedHope to search blood or register as a donor"
        )

        if (state.authError != null) {
            RedHopeErrorBanner(message = state.authError)
        }

        RedHopeCard(modifier = Modifier.fillMaxWidth()) {
            RedHopeTextField(
                value = state.fullName,
                onValueChange = onNameChange,
                label = "Full Name",
                errorMessage = state.fullNameError
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            RedHopeTextField(
                value = state.email,
                onValueChange = onEmailChange,
                label = "Email",
                errorMessage = state.emailError,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email)
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            RedHopeTextField(
                value = state.phone,
                onValueChange = onPhoneChange,
                label = "Phone Number",
                placeholder = "+91 98765 43210",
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
                label = "State (Optional)"
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            Text(
                text = "Register as Donor Now? (Optional)",
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
            BloodGroupSelector(
                selectedBloodGroup = state.bloodGroup,
                onSelect = onBloodGroupChange
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            RedHopeTextField(
                value = state.password,
                onValueChange = onPasswordChange,
                label = "Password (min 8 characters)",
                errorMessage = state.passwordError,
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password)
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.lg))

            RedHopePrimaryButton(
                text = if (state.isSubmitting) "Creating account..." else "Create Account",
                onClick = onSubmit,
                enabled = !state.isSubmitting,
                modifier = Modifier.fillMaxWidth()
            )
        }

        RedHopeTextButton(
            text = "Already have an account? Sign in",
            onClick = onNavigateToLogin,
            modifier = Modifier.fillMaxWidth()
        )
    }
}
