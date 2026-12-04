package com.redhope.app.ui.feature.auth

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.Gender
import com.redhope.app.domain.model.UserProfile
import com.redhope.app.domain.repository.AuthRepository
import com.redhope.app.domain.validation.Validators
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class LoginFormState(
    val email: String = "",
    val password: String = "",
    val emailError: String? = null,
    val passwordError: String? = null,
    val isSubmitting: Boolean = false,
    val authError: String? = null
)

data class RegisterFormState(
    val fullName: String = "",
    val email: String = "",
    val phone: String = "",
    val age: String = "",
    val gender: Gender? = null,
    val addressLine: String = "",
    val city: String = "",
    val district: String = "",
    val state: String = "",
    val pincode: String = "",
    val latitude: Double? = null,
    val longitude: Double? = null,
    val isDetectingLocation: Boolean = false,
    val locationStatusMessage: String? = null,
    val bloodGroup: BloodGroup? = null,
    val password: String = "",
    val fullNameError: String? = null,
    val emailError: String? = null,
    val phoneError: String? = null,
    val ageError: String? = null,
    val genderError: String? = null,
    val cityError: String? = null,
    val passwordError: String? = null,
    val isSubmitting: Boolean = false,
    val authError: String? = null
)

class AuthViewModel(
    private val authRepository: AuthRepository,
    dispatcher: CoroutineDispatcher = Dispatchers.Main.immediate
) {
    private val scope = CoroutineScope(SupervisorJob() + dispatcher)

    val currentUser: StateFlow<UserProfile?> = authRepository.currentUser

    private val _loginState = MutableStateFlow(LoginFormState())
    val loginState: StateFlow<LoginFormState> = _loginState.asStateFlow()

    private val _registerState = MutableStateFlow(RegisterFormState())
    val registerState: StateFlow<RegisterFormState> = _registerState.asStateFlow()

    init {
        scope.launch {
            authRepository.restoreSession()
        }
    }

    fun onLoginEmailChange(value: String) {
        _loginState.update { it.copy(email = value, emailError = null, authError = null) }
    }

    fun onLoginPasswordChange(value: String) {
        _loginState.update { it.copy(password = value, passwordError = null, authError = null) }
    }

    fun submitLogin() {
        val current = _loginState.value
        val emailError = Validators.validateLoginIdentifier(current.email)
        val passwordError = Validators.validatePassword(current.password, minLength = 1)

        if (emailError != null || passwordError != null) {
            _loginState.update {
                it.copy(emailError = emailError, passwordError = passwordError)
            }
            return
        }

        _loginState.update { it.copy(isSubmitting = true, authError = null) }
        scope.launch {
            val result = authRepository.login(current.email, current.password)
            _loginState.update { state ->
                result.fold(
                    onSuccess = { LoginFormState() },
                    onFailure = { error ->
                        state.copy(
                            isSubmitting = false,
                            authError = error.message ?: "Unable to sign in."
                        )
                    }
                )
            }
        }
    }

    fun onRegisterNameChange(value: String) {
        _registerState.update { it.copy(fullName = value, fullNameError = null, authError = null) }
    }

    fun onRegisterEmailChange(value: String) {
        _registerState.update { it.copy(email = value, emailError = null, authError = null) }
    }

    fun onRegisterPhoneChange(value: String) {
        _registerState.update { it.copy(phone = value, phoneError = null, authError = null) }
    }

    fun onRegisterAgeChange(value: String) {
        val digitsOnly = value.filter { it.isDigit() }.take(3)
        _registerState.update { it.copy(age = digitsOnly, ageError = null, authError = null) }
    }

    fun onRegisterGenderChange(value: Gender) {
        _registerState.update { it.copy(gender = value, genderError = null, authError = null) }
    }

    fun onRegisterAddressLineChange(value: String) {
        _registerState.update { it.copy(addressLine = value, authError = null) }
    }

    fun onRegisterDistrictChange(value: String) {
        _registerState.update { it.copy(district = value, authError = null) }
    }

    fun onRegisterPincodeChange(value: String) {
        val cleaned = value.filter { it.isDigit() || it.isWhitespace() || it == '-' }.take(12)
        _registerState.update { it.copy(pincode = cleaned, authError = null) }
    }

    fun onRegisterCityChange(value: String) {
        _registerState.update { it.copy(city = value, cityError = null, authError = null) }
    }

    fun onRegisterStateChange(value: String) {
        _registerState.update { it.copy(state = value, authError = null) }
    }

    fun onRegisterLocationDetecting(detecting: Boolean) {
        _registerState.update {
            it.copy(
                isDetectingLocation = detecting,
                locationStatusMessage = if (detecting) "Detecting your live location..." else it.locationStatusMessage
            )
        }
    }

    fun onRegisterLocationDetected(
        latitude: Double,
        longitude: Double,
        city: String?,
        state: String?,
        addressLine: String? = null,
        district: String? = null,
        pincode: String? = null
    ) {
        _registerState.update { current ->
            val resolvedAddress = addressLine?.takeIf { it.isNotBlank() } ?: current.addressLine
            val resolvedCity = city?.takeIf { it.isNotBlank() } ?: current.city
            val resolvedDistrict = district?.takeIf { it.isNotBlank() } ?: current.district
            val resolvedState = state?.takeIf { it.isNotBlank() } ?: current.state
            val resolvedPincode = pincode?.takeIf { it.isNotBlank() } ?: current.pincode
            val label = listOfNotNull(
                resolvedCity.takeIf { it.isNotBlank() },
                resolvedState.takeIf { it.isNotBlank() }
            ).joinToString(", ").ifBlank { "GPS coordinates captured" }
            current.copy(
                addressLine = resolvedAddress,
                city = resolvedCity,
                district = resolvedDistrict,
                state = resolvedState,
                pincode = resolvedPincode,
                latitude = latitude,
                longitude = longitude,
                isDetectingLocation = false,
                cityError = if (resolvedCity.isNotBlank()) null else current.cityError,
                locationStatusMessage = "Using live location ($label)"
            )
        }
    }

    fun onRegisterLocationError(message: String) {
        _registerState.update {
            it.copy(
                isDetectingLocation = false,
                locationStatusMessage = message
            )
        }
    }

    fun onRegisterBloodGroupChange(value: BloodGroup?) {
        _registerState.update { it.copy(bloodGroup = value, authError = null) }
    }

    fun onRegisterPasswordChange(value: String) {
        _registerState.update { it.copy(password = value, passwordError = null, authError = null) }
    }

    /**
     * Validates the fields belonging to a single slide of the interactive signup flow.
     */
    fun validateRegisterStep(step: Int): Boolean {
        val current = _registerState.value
        return when (step) {
            0 -> {
                val nameError = Validators.validateMinLength(current.fullName, 2, "Full name")
                val phoneError = Validators.validatePhone(current.phone)
                val emailError = Validators.validateOptionalEmail(current.email)
                val ageError = Validators.validateAge(current.age)
                val genderError = if (current.gender == null) "Gender is required." else null
                _registerState.update {
                    it.copy(
                        fullNameError = nameError,
                        phoneError = phoneError,
                        emailError = emailError,
                        ageError = ageError,
                        genderError = genderError
                    )
                }
                nameError == null && phoneError == null && emailError == null && ageError == null && genderError == null
            }
            1 -> {
                val cityError = Validators.validateRequired(current.city, "City")
                _registerState.update {
                    it.copy(cityError = cityError)
                }
                cityError == null
            }
            2 -> true
            3 -> {
                val passwordError = Validators.validatePassword(current.password, minLength = 8)
                _registerState.update { it.copy(passwordError = passwordError) }
                passwordError == null
            }
            else -> true
        }
    }

    fun submitRegister() {
        val current = _registerState.value
        val nameError = Validators.validateMinLength(current.fullName, 2, "Full name")
        val phoneError = Validators.validatePhone(current.phone)
        val emailError = Validators.validateOptionalEmail(current.email)
        val ageError = Validators.validateAge(current.age)
        val genderError = if (current.gender == null) "Gender is required." else null
        val cityError = Validators.validateRequired(current.city, "City")
        val passwordError = Validators.validatePassword(current.password, minLength = 8)

        if (nameError != null || phoneError != null || emailError != null || ageError != null || genderError != null || cityError != null || passwordError != null) {
            _registerState.update {
                it.copy(
                    fullNameError = nameError,
                    phoneError = phoneError,
                    emailError = emailError,
                    ageError = ageError,
                    genderError = genderError,
                    cityError = cityError,
                    passwordError = passwordError
                )
            }
            return
        }

        _registerState.update { it.copy(isSubmitting = true, authError = null) }
        scope.launch {
            val result = authRepository.register(
                fullName = current.fullName,
                email = current.email,
                phone = current.phone,
                city = current.city,
                state = current.state,
                bloodGroup = current.bloodGroup,
                password = current.password,
                latitude = current.latitude,
                longitude = current.longitude,
                age = current.age.trim().toIntOrNull(),
                gender = current.gender,
                addressLine = current.addressLine,
                district = current.district,
                pincode = current.pincode
            )
            _registerState.update { state ->
                result.fold(
                    onSuccess = { RegisterFormState() },
                    onFailure = { error ->
                        state.copy(
                            isSubmitting = false,
                            authError = error.message ?: "Unable to create account."
                        )
                    }
                )
            }
        }
    }

    fun logout() {
        scope.launch {
            authRepository.logout()
        }
    }
}
