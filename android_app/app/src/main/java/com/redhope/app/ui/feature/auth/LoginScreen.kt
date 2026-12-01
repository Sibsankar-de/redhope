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
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.RedHopeSpacing

@Composable
fun LoginScreen(
    state: LoginFormState,
    onEmailChange: (String) -> Unit,
    onPasswordChange: (String) -> Unit,
    onSubmit: () -> Unit,
    onUseDemoAccount: () -> Unit,
    onNavigateToRegister: () -> Unit,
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
            title = "RedHope",
            subtitle = "Blood availability & emergency coordination"
        )

        if (state.authError != null) {
            RedHopeErrorBanner(message = state.authError)
        }

        RedHopeCard(modifier = Modifier.fillMaxWidth()) {
            Text(
                text = "Sign in",
                style = MaterialTheme.typography.titleLarge,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            Text(
                text = "Access blood search, emergency requests, and donor management.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            RedHopeTextField(
                value = state.email,
                onValueChange = onEmailChange,
                label = "Email",
                placeholder = "name@example.org",
                errorMessage = state.emailError,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email)
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            RedHopeTextField(
                value = state.password,
                onValueChange = onPasswordChange,
                label = "Password",
                errorMessage = state.passwordError,
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password)
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.lg))

            RedHopePrimaryButton(
                text = if (state.isSubmitting) "Signing in..." else "Sign In",
                onClick = onSubmit,
                enabled = !state.isSubmitting,
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

            RedHopeOutlinedButton(
                text = "Fill Demo Credentials",
                onClick = onUseDemoAccount,
                enabled = !state.isSubmitting,
                modifier = Modifier.fillMaxWidth()
            )
        }

        RedHopeTextButton(
            text = "New to RedHope? Create an account",
            onClick = onNavigateToRegister,
            modifier = Modifier.fillMaxWidth()
        )
    }
}
