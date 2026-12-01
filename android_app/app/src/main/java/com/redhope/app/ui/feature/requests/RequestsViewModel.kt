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
    val address: String = "",
    val city: String = "",
    val state: String = "",
    val contactPhone: String = "",
    val urgency: RequestUrgency = RequestUrgency.CRITICAL,
    val notes: String = "",
    val targetOrganizationId: String? = null,
    val patientNameError: String? = null,
    val unitsError: String? = null,
    val addressError: String? = null,
    val cityError: String? = null,
    val stateError: String? = null,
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

    private val _errorMessage = MutableStateFlow<String?>(null)
    val errorMessage: StateFlow<String?> = _errorMessage.asStateFlow()

    init {
        refreshRequests()
    }

    fun refreshRequests() {
        scope.launch {
            _errorMessage.value = null
            bloodRequestRepository.refreshRequests().onFailure { err ->
                _errorMessage.value = err.message ?: "Unable to load blood requests."
            }
        }
    }

    fun prefillFromOrganization(organization: Organization) {
        _formState.update {
            it.copy(
                hospitalName = organization.name,
                address = organization.address,
                city = organization.city,
                state = organization.state,
                targetOrganizationId = organization.id,
                addressError = null,
                cityError = null,
                stateError = null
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
        _formState.update { it.copy(hospitalName = value, submitError = null) }
    }

    fun onAddressChange(value: String) {
        _formState.update { it.copy(address = value, addressError = null, submitError = null) }
    }

    fun onCityChange(value: String) {
        _formState.update { it.copy(city = value, cityError = null, submitError = null) }
    }

    fun onStateChange(value: String) {
        _formState.update { it.copy(state = value, stateError = null, submitError = null) }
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
        val patientError = Validators.validateMinLength(current.patientName, 2, "Patient name")
        val unitsError = Validators.validateUnits(current.unitsText)
        val addressError = Validators.validateMinLength(current.address, 3, "Address")
        val cityError = Validators.validateRequired(current.city, "City")
        val stateError = Validators.validateRequired(current.state, "State")
        val phoneError = Validators.validatePhone(current.contactPhone)

        if (patientError != null || unitsError != null || addressError != null || cityError != null || stateError != null || phoneError != null) {
            _formState.update {
                it.copy(
                    patientNameError = patientError,
                    unitsError = unitsError,
                    addressError = addressError,
                    cityError = cityError,
                    stateError = stateError,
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
                    address = current.address,
                    city = current.city,
                    state = current.state,
                    contactPhone = current.contactPhone,
                    urgency = current.urgency,
                    notes = current.notes,
                    targetOrganizationId = current.targetOrganizationId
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
            bloodRequestRepository.cancelRequest(requestId).onFailure { err ->
                _errorMessage.value = err.message ?: "Unable to cancel request."
            }
        }
    }
}
