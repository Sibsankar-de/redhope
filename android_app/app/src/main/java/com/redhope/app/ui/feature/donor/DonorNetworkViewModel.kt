package com.redhope.app.ui.feature.donor

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.DonationRecord
import com.redhope.app.domain.model.DonorEligibilityStatus
import com.redhope.app.domain.model.DonorStats
import com.redhope.app.domain.model.LogDonationInput
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.repository.DonorNetworkRepository
import com.redhope.app.domain.repository.NotificationRepository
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

data class LogDonationFormState(
    val donationDate: String = "",
    val organizationName: String = "",
    val city: String = "",
    val bloodGroup: BloodGroup = BloodGroup.O_POSITIVE,
    val unitsText: String = "1",
    val campName: String = "",
    val notes: String = "",
    val dateError: String? = null,
    val organizationError: String? = null,
    val cityError: String? = null,
    val unitsError: String? = null,
    val isSubmitting: Boolean = false,
    val feedbackMessage: String? = null,
    val errorMessage: String? = null
)

class DonorNetworkViewModel(
    private val donorNetworkRepository: DonorNetworkRepository,
    private val profileRepository: ProfileRepository,
    private val notificationRepository: NotificationRepository,
    dispatcher: CoroutineDispatcher = Dispatchers.Main.immediate
) {
    private val scope = CoroutineScope(SupervisorJob() + dispatcher)

    val donationHistory: StateFlow<List<DonationRecord>> = donorNetworkRepository.donationHistory
    val donorStats: StateFlow<DonorStats> = donorNetworkRepository.donorStats

    private val _formState = MutableStateFlow(LogDonationFormState())
    val formState: StateFlow<LogDonationFormState> = _formState.asStateFlow()

    init {
        scope.launch {
            donorNetworkRepository.refreshDonationHistory()
        }
        scope.launch {
            profileRepository.profile.collect { user ->
                if (user != null) {
                    donorNetworkRepository.syncEligibility(
                        user.donorRegistration?.lastDonationDate.orEmpty()
                    )
                    _formState.update { current ->
                        current.copy(
                            bloodGroup = user.bloodGroup ?: current.bloodGroup,
                            city = current.city.ifBlank { user.city }
                        )
                    }
                }
            }
        }
    }

    fun onDonationDateChange(value: String) {
        _formState.update { it.copy(donationDate = value, dateError = null, feedbackMessage = null, errorMessage = null) }
    }

    fun onOrganizationNameChange(value: String) {
        _formState.update { it.copy(organizationName = value, organizationError = null, feedbackMessage = null, errorMessage = null) }
    }

    fun onCityChange(value: String) {
        _formState.update { it.copy(city = value, cityError = null, feedbackMessage = null, errorMessage = null) }
    }

    fun onBloodGroupChange(value: BloodGroup) {
        _formState.update { it.copy(bloodGroup = value) }
    }

    fun onUnitsChange(value: String) {
        _formState.update { it.copy(unitsText = value, unitsError = null) }
    }

    fun onCampNameChange(value: String) {
        _formState.update { it.copy(campName = value) }
    }

    fun onNotesChange(value: String) {
        _formState.update { it.copy(notes = value) }
    }

    fun logDonation() {
        val current = _formState.value
        val dateError = Validators.validateIsoDate(current.donationDate, "Donation date")
        val orgError = Validators.validateMinLength(current.organizationName, 2, "Organization")
        val cityError = Validators.validateRequired(current.city, "City")
        val unitsError = Validators.validateDonationUnits(current.unitsText)

        if (dateError != null || orgError != null || cityError != null || unitsError != null) {
            _formState.update {
                it.copy(
                    dateError = dateError,
                    organizationError = orgError,
                    cityError = cityError,
                    unitsError = unitsError
                )
            }
            return
        }

        _formState.update { it.copy(isSubmitting = true, feedbackMessage = null, errorMessage = null) }
        scope.launch {
            donorNetworkRepository.logDonation(
                LogDonationInput(
                    donationDate = current.donationDate,
                    organizationName = current.organizationName,
                    city = current.city,
                    bloodGroup = current.bloodGroup,
                    unitsDonated = current.unitsText.trim().toInt(),
                    campName = current.campName,
                    notes = current.notes
                )
            ).fold(
                onSuccess = {
                    _formState.update {
                        it.copy(
                            donationDate = "",
                            organizationName = "",
                            unitsText = "1",
                            campName = "",
                            notes = "",
                            isSubmitting = false,
                            feedbackMessage = "Donation logged and milestones updated."
                        )
                    }
                },
                onFailure = { err ->
                    _formState.update {
                        it.copy(
                            isSubmitting = false,
                            errorMessage = err.message ?: "Unable to log donation."
                        )
                    }
                }
            )
        }
    }

    fun scheduleDonationReminder() {
        val stats = donorStats.value
        scope.launch {
            val message = if (stats.eligibilityStatus == DonorEligibilityStatus.ELIGIBLE) {
                "You are eligible to donate blood today. Check nearby requests or donation camps."
            } else {
                "You will be eligible to donate again on ${stats.nextEligibleDateLabel} (${stats.daysUntilEligible} days remaining)."
            }
            notificationRepository.recordLocalReminder(
                title = "Donation Eligibility Reminder",
                message = message,
                category = NotificationCategory.DONATION_REMINDER
            )
            _formState.update {
                it.copy(feedbackMessage = "Donation reminder added to your Alerts.")
            }
        }
    }
}
