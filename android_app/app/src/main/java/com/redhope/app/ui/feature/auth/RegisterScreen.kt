package com.redhope.app.ui.feature.auth

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.MyLocation
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material.icons.outlined.VisibilityOff
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuAnchorType
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.redhope.app.data.location.DeviceLocationProvider
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.Gender
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.BloodGroupSelector
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeLogoFull
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeProgressBar
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.RedHopeSpacing
import kotlinx.coroutines.launch

private val SIGNUP_STEP_TITLES = listOf(
    "Your Identity",
    "Contact & City",
    "Donor Profile",
    "Secure Account"
)

private val QUICK_CITIES = listOf("Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune")

@OptIn(ExperimentalLayoutApi::class, ExperimentalMaterial3Api::class)
@Composable
fun RegisterScreen(
    state: RegisterFormState,
    onNameChange: (String) -> Unit,
    onEmailChange: (String) -> Unit,
    onPhoneChange: (String) -> Unit,
    onAgeChange: (String) -> Unit = {},
    onGenderChange: (Gender) -> Unit = {},
    onAddressLineChange: (String) -> Unit = {},
    onCityChange: (String) -> Unit,
    onDistrictChange: (String) -> Unit = {},
    onStateChange: (String) -> Unit,
    onPincodeChange: (String) -> Unit = {},
    onBloodGroupChange: (BloodGroup?) -> Unit,
    onPasswordChange: (String) -> Unit,
    onValidateStep: (Int) -> Boolean,
    onSubmit: () -> Unit,
    onNavigateToLogin: () -> Unit,
    onLocationDetecting: (Boolean) -> Unit = {},
    onLocationDetected: (Double, Double, String?, String?, String?, String?, String?) -> Unit = { _, _, _, _, _, _, _ -> },
    onLocationError: (String) -> Unit = {},
    modifier: Modifier = Modifier
) {
    val pagerState = rememberPagerState(pageCount = { SIGNUP_STEP_TITLES.size })
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    val haptic = LocalHapticFeedback.current
    var passwordVisible by remember { mutableStateOf(false) }

    val detectLocation: () -> Unit = {
        onLocationDetecting(true)
        scope.launch {
            DeviceLocationProvider.fetchCurrentLocation(context).fold(
                onSuccess = { resolved ->
                    onLocationDetected(
                        resolved.latitude,
                        resolved.longitude,
                        resolved.city,
                        resolved.state,
                        resolved.addressLine,
                        resolved.district,
                        resolved.pincode
                    )
                },
                onFailure = { err ->
                    onLocationError(err.message ?: "Unable to detect live location.")
                }
            )
        }
    }

    val locationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        val granted = grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        if (granted) {
            detectLocation()
        } else {
            onLocationError("Location permission denied. You can enter your city manually.")
        }
    }

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(RedHopeSpacing.lg),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            RedHopeLogoFull(height = 26.dp)
            RedHopeStatusBadge(
                text = "Step ${pagerState.currentPage + 1} of ${SIGNUP_STEP_TITLES.size}",
                tone = BadgeTone.PRIMARY
            )
        }

        Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
            Text(
                text = SIGNUP_STEP_TITLES[pagerState.currentPage],
                style = MaterialTheme.typography.headlineMedium,
                color = MaterialTheme.colorScheme.onBackground
            )
            RedHopeProgressBar(
                progress = (pagerState.currentPage + 1).toFloat() / SIGNUP_STEP_TITLES.size.toFloat()
            )
        }

        if (state.authError != null) {
            RedHopeErrorBanner(message = state.authError)
        }

        HorizontalPager(
            state = pagerState,
            userScrollEnabled = false,
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
        ) { page ->
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
            ) {
                when (page) {
                    0 -> {
                        RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                text = "Let's start with your identity & contact",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                            Text(
                                text = "Phone number is required. Email is optional.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                            RedHopeTextField(
                                value = state.fullName,
                                onValueChange = onNameChange,
                                label = "Full Name",
                                placeholder = "Aarav Sharma",
                                errorMessage = state.fullNameError
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                            RedHopeTextField(
                                value = state.phone,
                                onValueChange = onPhoneChange,
                                label = "Phone Number *",
                                placeholder = "+91 98765 43210",
                                errorMessage = state.phoneError,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone)
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                            RedHopeTextField(
                                value = state.email,
                                onValueChange = onEmailChange,
                                label = "Email (Optional)",
                                placeholder = "name@example.org",
                                errorMessage = state.emailError,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email)
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                                verticalAlignment = Alignment.Top
                            ) {
                                RedHopeTextField(
                                    value = state.age,
                                    onValueChange = onAgeChange,
                                    label = "Age *",
                                    placeholder = "24",
                                    errorMessage = state.ageError,
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    modifier = Modifier.weight(0.4f)
                                )
                                GenderDropdown(
                                    selectedGender = state.gender,
                                    errorMessage = state.genderError,
                                    onSelect = onGenderChange,
                                    modifier = Modifier.weight(0.6f)
                                )
                            }
                        }
                    }

                    1 -> {
                        LaunchedEffect(pagerState.currentPage) {
                            if (DeviceLocationProvider.hasLocationPermission(context) &&
                                state.latitude == null &&
                                !state.isDetectingLocation &&
                                state.addressLine.isBlank() &&
                                state.city.isBlank()
                            ) {
                                detectLocation()
                            }
                        }

                        RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                text = "Where are you located?",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                            Text(
                                text = "Tap the location icon to auto-fill your full address or enter it manually.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                            RedHopeTextField(
                                value = state.addressLine,
                                onValueChange = onAddressLineChange,
                                label = "Address Line",
                                placeholder = "House/Flat, Street, Area",
                                trailingIcon = {
                                    IconButton(
                                        onClick = {
                                            if (DeviceLocationProvider.hasLocationPermission(context)) {
                                                detectLocation()
                                            } else {
                                                locationPermissionLauncher.launch(
                                                    arrayOf(
                                                        Manifest.permission.ACCESS_FINE_LOCATION,
                                                        Manifest.permission.ACCESS_COARSE_LOCATION
                                                    )
                                                )
                                            }
                                        },
                                        enabled = !state.isDetectingLocation
                                    ) {
                                        if (state.isDetectingLocation) {
                                            CircularProgressIndicator(
                                                modifier = Modifier.size(18.dp),
                                                strokeWidth = 2.dp
                                            )
                                        } else {
                                            Icon(
                                                imageVector = Icons.Outlined.MyLocation,
                                                contentDescription = "Auto-fill with live location",
                                                tint = if (state.latitude != null) {
                                                    MaterialTheme.colorScheme.primary
                                                } else {
                                                    MaterialTheme.colorScheme.onSurfaceVariant
                                                }
                                            )
                                        }
                                    }
                                }
                            )
                            if (state.locationStatusMessage != null) {
                                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                                Text(
                                    text = state.locationStatusMessage,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (state.latitude != null) {
                                        MaterialTheme.colorScheme.primary
                                    } else {
                                        MaterialTheme.colorScheme.onSurfaceVariant
                                    }
                                )
                            }
                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                            RedHopeTextField(
                                value = state.city,
                                onValueChange = onCityChange,
                                label = "City *",
                                placeholder = "Bengaluru",
                                errorMessage = state.cityError
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

                            Text(
                                text = "Quick select city",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                                verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                            ) {
                                QUICK_CITIES.forEach { city ->
                                    RedHopeSelectableChip(
                                        label = city,
                                        selected = state.city.equals(city, ignoreCase = true),
                                        onClick = { onCityChange(city) }
                                    )
                                }
                            }
                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                            ) {
                                RedHopeTextField(
                                    value = state.district,
                                    onValueChange = onDistrictChange,
                                    label = "District",
                                    placeholder = "Bengaluru Urban",
                                    modifier = Modifier.weight(1f)
                                )
                                RedHopeTextField(
                                    value = state.pincode,
                                    onValueChange = onPincodeChange,
                                    label = "Pincode",
                                    placeholder = "560001",
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    modifier = Modifier.weight(0.75f)
                                )
                            }
                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                            RedHopeTextField(
                                value = state.state,
                                onValueChange = onStateChange,
                                label = "State",
                                placeholder = "Karnataka"
                            )
                        }
                    }

                    2 -> {
                        RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                text = "Register as a Blood Donor? (Optional)",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                            Text(
                                text = "Select your blood group now or skip and join anytime from Donor Hub.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                            BloodGroupSelector(
                                selectedBloodGroup = state.bloodGroup,
                                onSelect = onBloodGroupChange
                            )

                            AnimatedVisibility(visible = state.bloodGroup != null) {
                                Column {
                                    Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                                    RedHopeDivider()
                                    Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                                    RedHopeStatusBadge(
                                        text = "Donor Opt-In: ${state.bloodGroup?.label ?: ""}",
                                        tone = BadgeTone.SUCCESS
                                    )
                                    Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                                    Text(
                                        text = "You will be notified of nearby urgent requests matching ${state.bloodGroup?.label ?: "your group"}.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                            }

                            if (state.bloodGroup != null) {
                                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                                RedHopeTextButton(
                                    text = "Skip donor registration for now",
                                    onClick = { onBloodGroupChange(null) }
                                )
                            }
                        }
                    }

                    3 -> {
                        RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                text = "Create your password",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                            Text(
                                text = "Use at least 8 characters to keep your RedHope account secure.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                            RedHopeTextField(
                                value = state.password,
                                onValueChange = onPasswordChange,
                                label = "Password (min 8 characters)",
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

                            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                            val strength = (state.password.length.coerceAtMost(12) / 12f)
                            RedHopeProgressBar(progress = strength)
                            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                            Text(
                                text = when {
                                    state.password.isEmpty() -> "Enter a password"
                                    state.password.length < 8 -> "Too short (${state.password.length}/8)"
                                    state.password.length < 11 -> "Good password strength"
                                    else -> "Strong password"
                                },
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )

                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                            RedHopeDivider()
                            Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                            Text(
                                text = "Account Summary",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                            Text(
                                text = "${state.fullName.ifBlank { "—" }} • ${state.email.ifBlank { "—" }}",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Text(
                                text = "${state.city.ifBlank { "—" }} • ${state.bloodGroup?.label ?: "Standard Member"}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }

        Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
            ) {
                if (pagerState.currentPage > 0) {
                    RedHopeOutlinedButton(
                        text = "Back",
                        onClick = {
                            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                            scope.launch {
                                pagerState.animateScrollToPage(pagerState.currentPage - 1)
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                }

                if (pagerState.currentPage < SIGNUP_STEP_TITLES.lastIndex) {
                    RedHopePrimaryButton(
                        text = "Continue",
                        onClick = {
                            if (onValidateStep(pagerState.currentPage)) {
                                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                scope.launch {
                                    pagerState.animateScrollToPage(pagerState.currentPage + 1)
                                }
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                } else {
                    RedHopePrimaryButton(
                        text = if (state.isSubmitting) "Creating account..." else "Create Account",
                        onClick = {
                            if (onValidateStep(pagerState.currentPage)) {
                                onSubmit()
                            }
                        },
                        enabled = !state.isSubmitting,
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            RedHopeTextButton(
                text = "Already have an account? Sign in",
                onClick = onNavigateToLogin,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun GenderDropdown(
    selectedGender: Gender?,
    errorMessage: String?,
    onSelect: (Gender) -> Unit,
    modifier: Modifier = Modifier
) {
    var expanded by remember { mutableStateOf(false) }

    Column(modifier = modifier) {
        ExposedDropdownMenuBox(
            expanded = expanded,
            onExpandedChange = { expanded = !expanded },
            modifier = Modifier.fillMaxWidth()
        ) {
            OutlinedTextField(
                value = selectedGender?.label.orEmpty(),
                onValueChange = {},
                readOnly = true,
                singleLine = true,
                isError = errorMessage != null,
                label = { Text(text = "Gender *", style = MaterialTheme.typography.bodyMedium) },
                placeholder = { Text(text = "Select", style = MaterialTheme.typography.bodyMedium) },
                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = expanded) },
                shape = MaterialTheme.shapes.small,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = MaterialTheme.colorScheme.outlineVariant,
                    errorBorderColor = MaterialTheme.colorScheme.error,
                    focusedContainerColor = MaterialTheme.colorScheme.surface,
                    unfocusedContainerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f)
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .menuAnchor(ExposedDropdownMenuAnchorType.PrimaryNotEditable)
            )
            ExposedDropdownMenu(
                expanded = expanded,
                onDismissRequest = { expanded = false }
            ) {
                Gender.entries.forEach { gender ->
                    val isSelected = selectedGender == gender
                    DropdownMenuItem(
                        text = {
                            Text(
                                text = gender.label,
                                style = MaterialTheme.typography.bodyMedium,
                                color = if (isSelected) {
                                    MaterialTheme.colorScheme.primary
                                } else {
                                    MaterialTheme.colorScheme.onSurface
                                }
                            )
                        },
                        trailingIcon = if (isSelected) {
                            {
                                Icon(
                                    imageVector = Icons.Outlined.Check,
                                    contentDescription = "Selected",
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        } else {
                            null
                        },
                        onClick = {
                            onSelect(gender)
                            expanded = false
                        }
                    )
                }
            }
        }
        if (errorMessage != null) {
            Text(
                text = errorMessage,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.error,
                modifier = Modifier.padding(
                    start = RedHopeSpacing.xs,
                    top = RedHopeSpacing.xs
                )
            )
        }
    }
}
