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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material.icons.outlined.VisibilityOff
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeLogoFull
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.RedHopeSpacing

@Composable
fun LoginScreen(
    state: LoginFormState,
    onEmailChange: (String) -> Unit,
    onPasswordChange: (String) -> Unit,
    onSubmit: () -> Unit,
    onNavigateToRegister: () -> Unit,
    onNavigateToOnboarding: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    var passwordVisible by remember { mutableStateOf(false) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(RedHopeSpacing.lg),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        RedHopeLogoFull(height = 34.dp)
        Text(
            text = "Blood availability & emergency coordination",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        RedHopeDivider()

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
                label = "Email or Phone Number",
                placeholder = "name@example.org or +91 98765 43210",
                errorMessage = state.emailError,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text)
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

            RedHopeTextField(
                value = state.password,
                onValueChange = onPasswordChange,
                label = "Password",
                errorMessage = state.passwordError,
                visualTransformation = if (passwordVisible) {
                    VisualTransformation.None
                } else {
                    PasswordVisualTransformation()
                },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                trailingIcon = {
                    IconButton(onClick = { passwordVisible = !passwordVisible }) {
                        Icon(
                            imageVector = if (passwordVisible) {
                                Icons.Outlined.VisibilityOff
                            } else {
                                Icons.Outlined.Visibility
                            },
                            contentDescription = if (passwordVisible) "Hide password" else "Show password"
                        )
                    }
                }
            )
            Spacer(modifier = Modifier.height(RedHopeSpacing.lg))

            RedHopePrimaryButton(
                text = if (state.isSubmitting) "Signing in..." else "Sign In",
                onClick = onSubmit,
                enabled = !state.isSubmitting,
                modifier = Modifier.fillMaxWidth()
            )
        }

        RedHopeOutlinedButton(
            text = "New to RedHope? Create an account",
            onClick = onNavigateToRegister,
            modifier = Modifier.fillMaxWidth()
        )

        if (onNavigateToOnboarding != null) {
            RedHopeTextButton(
                text = "Explore RedHope Features",
                onClick = onNavigateToOnboarding,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}
