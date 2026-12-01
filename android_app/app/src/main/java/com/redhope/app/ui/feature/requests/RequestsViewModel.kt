package com.redhope.app.ui.feature.requests

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.domain.repository.BloodRequestRepository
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

data class CreateRequestFormState(
    val patientName: String = "",
    val bloodGroup: BloodGroup = BloodGroup.O_POSITIVE,
    val unitsText: String = "1",
    val hospitalName: String = "",
    val city: String = "",
    val contactPhone: String = "",
    val urgency: RequestUrgency = RequestUrgency.CRITICAL,
    val notes: String = "",
    val patientNameError: String? = null,
    val unitsError: String? = null,
    val hospitalNameError: String? = null,
    val cityError: String? = null,
    val contactPhoneError: String? = null,
    val isSubmitting: Boolean = false,
    val submitError: String? = null
)

class RequestsViewModel(
    private val bloodRequestRepository: BloodRequestRepository,
    dispatcher: CoroutineDispatcher = Dispatchers.Main.immediate
) {
    private val scope = CoroutineScope(SupervisorJob() + dispatcher)

    val requests: StateFlow<List<BloodRequest>> = bloodRequestRepository.requests

    private val _formState = MutableStateFlow(CreateRequestFormState())
    val formState: StateFlow<CreateRequestFormState> = _formState.asStateFlow()

    fun prefillFromOrganization(organization: Organization) {
        _formState.update {
            it.copy(
                hospitalName = organization.name,
                city = organization.city,
                hospitalNameError = null,
                cityError = null
            )
        }
    }

    fun onPatientNameChange(value: String) {
        _formState.update { it.copy(patientName = value, patientNameError = null, submitError = null) }
    }

    fun onBloodGroupChange(value: BloodGroup) {
        _formState.update { it.copy(bloodGroup = value, submitError = null) }
    }

    fun onUnitsChange(value: String) {
        _formState.update { it.copy(unitsText = value, unitsError = null, submitError = null) }
    }

    fun onHospitalNameChange(value: String) {
        _formState.update { it.copy(hospitalName = value, hospitalNameError = null, submitError = null) }
    }

    fun onCityChange(value: String) {
        _formState.update { it.copy(city = value, cityError = null, submitError = null) }
    }

    fun onContactPhoneChange(value: String) {
        _formState.update { it.copy(contactPhone = value, contactPhoneError = null, submitError = null) }
    }

    fun onUrgencyChange(value: RequestUrgency) {
        _formState.update { it.copy(urgency = value, submitError = null) }
    }

    fun onNotesChange(value: String) {
        _formState.update { it.copy(notes = value) }
    }

    fun submitRequest(onSuccess: () -> Unit) {
        val current = _formState.value
        val patientError = Validators.validateRequired(current.patientName, "Patient name")
        val unitsError = Validators.validateUnits(current.unitsText)
        val hospitalError = Validators.validateRequired(current.hospitalName, "Hospital or location")
        val cityError = Validators.validateRequired(current.city, "City")
        val phoneError = Validators.validatePhone(current.contactPhone)

        if (patientError != null || unitsError != null || hospitalError != null || cityError != null || phoneError != null) {
            _formState.update {
                it.copy(
                    patientNameError = patientError,
                    unitsError = unitsError,
                    hospitalNameError = hospitalError,
                    cityError = cityError,
                    contactPhoneError = phoneError
                )
            }
            return
        }

        val units = current.unitsText.trim().toInt()
        _formState.update { it.copy(isSubmitting = true, submitError = null) }

        scope.launch {
            val result = bloodRequestRepository.createRequest(
                CreateBloodRequestInput(
                    patientName = current.patientName,
                    bloodGroup = current.bloodGroup,
                    unitsNeeded = units,
                    hospitalName = current.hospitalName,
                    city = current.city,
                    contactPhone = current.contactPhone,
                    urgency = current.urgency,
                    notes = current.notes
                )
            )
            result.fold(
                onSuccess = {
                    _formState.value = CreateRequestFormState()
                    onSuccess()
                },
                onFailure = { error ->
                    _formState.update {
                        it.copy(
                            isSubmitting = false,
                            submitError = error.message ?: "Unable to submit blood request."
                        )
                    }
                }
            )
        }
    }

    fun cancelRequest(requestId: String) {
        scope.launch {
            bloodRequestRepository.cancelRequest(requestId)
        }
    }

    fun advanceRequestStatus(requestId: String) {
        scope.launch {
            bloodRequestRepository.advanceRequestStatus(requestId)
        }
    }
}
