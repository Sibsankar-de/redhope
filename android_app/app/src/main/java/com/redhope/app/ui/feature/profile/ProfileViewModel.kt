package com.redhope.app.ui.feature.profile

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.UserActivitySummary
import com.redhope.app.domain.model.UserProfile
import com.redhope.app.domain.repository.ProfileRepository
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

data class ProfileUiState(
    val user: UserProfile? = null,
    val fullName: String = "",
    val phone: String = "",
    val city: String = "",
    val state: String = "",
    val address: String = "",
    val bloodGroup: BloodGroup? = null,
    val isDonorRegistered: Boolean = false,
    val isAvailableToDonate: Boolean = true,
    val lastDonationDate: String = "",
    val medicalNotes: String = "",
    val fullNameError: String? = null,
    val phoneError: String? = null,
    val cityError: String? = null,
    val donorBloodGroupError: String? = null,
    val feedbackMessage: String? = null,
    val errorMessage: String? = null,
    val isSaving: Boolean = false,
    val activitySummary: UserActivitySummary = UserActivitySummary(),
    val isLoadingSummary: Boolean = false
)

class ProfileViewModel(
    private val profileRepository: ProfileRepository,
    dispatcher: CoroutineDispatcher = Dispatchers.Main.immediate
) {
    private val scope = CoroutineScope(SupervisorJob() + dispatcher)

    private val _uiState = MutableStateFlow(ProfileUiState())
    val uiState: StateFlow<ProfileUiState> = _uiState.asStateFlow()

    init {
        scope.launch {
            profileRepository.profile.collect { profile ->
                if (profile != null) {
                    _uiState.update { state ->
                        state.copy(
                            user = profile,
                            fullName = profile.fullName,
                            phone = profile.phone,
                            city = profile.city,
                            state = profile.state,
                            address = profile.address,
                            bloodGroup = profile.bloodGroup,
                            isDonorRegistered = profile.isDonor,
                            isAvailableToDonate = profile.donorRegistration?.isAvailable ?: true,
                            lastDonationDate = profile.donorRegistration?.lastDonationDate.orEmpty(),
                            medicalNotes = profile.donorRegistration?.medicalNotes.orEmpty()
                        )
                    }
                } else {
                    _uiState.value = ProfileUiState()
                }
            }
        }
        scope.launch {
            profileRepository.activitySummary.collect { summary ->
                if (summary != null) {
                    _uiState.update { it.copy(activitySummary = summary, isLoadingSummary = false) }
                }
            }
        }
        refreshSummary()
    }

    fun refreshSummary() {
        _uiState.update { it.copy(isLoadingSummary = true) }
        scope.launch {
            val result = profileRepository.refreshActivitySummary()
            result.fold(
                onSuccess = { summary ->
                    _uiState.update { it.copy(activitySummary = summary, isLoadingSummary = false) }
                },
                onFailure = {
                    _uiState.update { it.copy(isLoadingSummary = false) }
                }
            )
        }
    }

    fun onFullNameChange(value: String) {
        _uiState.update { it.copy(fullName = value, fullNameError = null, feedbackMessage = null, errorMessage = null) }
    }

    fun onPhoneChange(value: String) {
        _uiState.update { it.copy(phone = value, phoneError = null, feedbackMessage = null, errorMessage = null) }
    }

    fun onCityChange(value: String) {
        _uiState.update { it.copy(city = value, cityError = null, feedbackMessage = null, errorMessage = null) }
    }

    fun onStateChange(value: String) {
        _uiState.update { it.copy(state = value, feedbackMessage = null, errorMessage = null) }
    }

    fun onAddressChange(value: String) {
        _uiState.update { it.copy(address = value, feedbackMessage = null, errorMessage = null) }
    }

    fun onBloodGroupChange(value: BloodGroup?) {
        _uiState.update { it.copy(bloodGroup = value, donorBloodGroupError = null, feedbackMessage = null, errorMessage = null) }
    }

    fun onAvailableToggle(available: Boolean) {
        _uiState.update { it.copy(isAvailableToDonate = available, feedbackMessage = null, errorMessage = null) }
    }

    fun onLastDonationDateChange(value: String) {
        _uiState.update { it.copy(lastDonationDate = value, feedbackMessage = null, errorMessage = null) }
    }

    fun onMedicalNotesChange(value: String) {
        _uiState.update { it.copy(medicalNotes = value, feedbackMessage = null, errorMessage = null) }
    }

    fun saveProfile() {
        val current = _uiState.value
        val nameError = Validators.validateMinLength(current.fullName, 2, "Full name")
        val phoneError = if (current.phone.isNotBlank()) Validators.validatePhone(current.phone) else null
        val cityError = Validators.validateRequired(current.city, "City")

        if (nameError != null || phoneError != null || cityError != null) {
            _uiState.update {
                it.copy(
                    fullNameError = nameError,
                    phoneError = phoneError,
                    cityError = cityError
                )
            }
            return
        }

        _uiState.update { it.copy(isSaving = true, feedbackMessage = null, errorMessage = null) }
        scope.launch {
            val result = profileRepository.updateProfile(
                fullName = current.fullName,
                phone = current.phone,
                city = current.city,
                state = current.state,
                address = current.address
            )
            _uiState.update { state ->
                result.fold(
                    onSuccess = {
                        state.copy(isSaving = false, feedbackMessage = "Profile updated.")
                    },
                    onFailure = { err ->
                        state.copy(isSaving = false, errorMessage = err.message ?: "Unable to update profile.")
                    }
                )
            }
        }
    }

    fun saveDonorRegistration() {
        val current = _uiState.value
        val group = current.bloodGroup
        if (group == null) {
            _uiState.update {
                it.copy(donorBloodGroupError = "Select your blood group to register as a donor.")
            }
            return
        }

        _uiState.update { it.copy(isSaving = true, feedbackMessage = null, errorMessage = null) }
        scope.launch {
            val result = if (current.isDonorRegistered) {
                profileRepository.updateDonorInfo(
                    bloodGroup = group,
                    isAvailable = current.isAvailableToDonate,
                    lastDonationDate = current.lastDonationDate,
                    medicalNotes = current.medicalNotes
                )
            } else {
                profileRepository.registerAsDonor(
                    bloodGroup = group,
                    lastDonationDate = current.lastDonationDate,
                    medicalNotes = current.medicalNotes
                )
            }
            _uiState.update { state ->
                result.fold(
                    onSuccess = {
                        val msg = if (current.isDonorRegistered) {
                            "Donor information updated."
                        } else {
                            "Registered as a blood donor."
                        }
                        state.copy(isSaving = false, feedbackMessage = msg)
                    },
                    onFailure = { err ->
                        state.copy(isSaving = false, errorMessage = err.message ?: "Unable to save donor details.")
                    }
                )
            }
        }
    }
}
