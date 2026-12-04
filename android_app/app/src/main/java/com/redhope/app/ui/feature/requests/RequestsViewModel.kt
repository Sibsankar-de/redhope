package com.redhope.app.ui.feature.requests

import com.redhope.app.domain.jyoti.JyotiNlpParser
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.ExtractedBloodRequest
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.model.RequestFlagReason
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.validation.Validators
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class RequestsTab(val label: String) {
    MY_REQUESTS("My Requests"),
    DONOR_ALERTS("Donor Alerts"),
    NEARBY_REQUESTS("Nearby Requests")
}

data class NearbyRequestsFilterState(
    val activeTab: RequestsTab = RequestsTab.MY_REQUESTS,
    val selectedBloodGroup: BloodGroup? = null,
    val locationQuery: String = "",
    val isLoading: Boolean = false
)

data class CoordinationUiState(
    val responseStatus: DonorResponseStatus = DonorResponseStatus.ACCEPTED,
    val unitsCommittedText: String = "1",
    val responseMessage: String = "",
    val progressTitle: String = "",
    val progressDescription: String = "",
    val progressStatus: RequestStatus? = null,
    val feedbackMessage: String? = null,
    val errorMessage: String? = null,
    val isSubmitting: Boolean = false,
    val flagReason: RequestFlagReason = RequestFlagReason.SUSPICIOUS_DETAILS,
    val flagDetails: String = "",
    val isFlagging: Boolean = false
)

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
    val quickFillPrompt: String = "",
    val quickFillSummary: String? = null,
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
    val nearbyRequests: StateFlow<List<BloodRequest>> = bloodRequestRepository.nearbyRequests
    val matchedRequests: StateFlow<List<BloodRequest>> = bloodRequestRepository.matchedRequests

    private val _filterState = MutableStateFlow(NearbyRequestsFilterState())
    val filterState: StateFlow<NearbyRequestsFilterState> = _filterState.asStateFlow()

    private val _selectedRequestId = MutableStateFlow<String?>(null)

    /** A request opened directly (e.g. from a notification) that is in no loaded list. */
    private val _directlyLoadedRequest = MutableStateFlow<BloodRequest?>(null)

    val selectedRequest: StateFlow<BloodRequest?> = combine(
        combine(requests, matchedRequests, nearbyRequests) { mine, matched, nearby -> mine + matched + nearby },
        _directlyLoadedRequest,
        _selectedRequestId
    ) { known, loaded, selectedId ->
        if (selectedId == null) null
        else known.firstOrNull { it.id == selectedId } ?: loaded?.takeIf { it.id == selectedId }
    }.stateIn(scope, SharingStarted.Eagerly, null)

    private val _coordinationState = MutableStateFlow(CoordinationUiState())
    val coordinationState: StateFlow<CoordinationUiState> = _coordinationState.asStateFlow()

    private val _formState = MutableStateFlow(CreateRequestFormState())
    val formState: StateFlow<CreateRequestFormState> = _formState.asStateFlow()

    private val _errorMessage = MutableStateFlow<String?>(null)
    val errorMessage: StateFlow<String?> = _errorMessage.asStateFlow()

    init {
        refreshRequests()
        refreshNearbyRequests()
        refreshMatchedRequests()
    }

    fun refreshMatchedRequests() {
        scope.launch {
            bloodRequestRepository.refreshMatchedRequests().onFailure { err ->
                _errorMessage.value = err.message ?: "Unable to load donor alerts."
            }
        }
    }

    fun selectTab(tab: RequestsTab) {
        _filterState.update { it.copy(activeTab = tab) }
    }

    fun onNearbyBloodGroupSelected(group: BloodGroup?) {
        _filterState.update { it.copy(selectedBloodGroup = group) }
        refreshNearbyRequests()
    }

    fun onNearbyLocationQueryChange(query: String) {
        _filterState.update { it.copy(locationQuery = query) }
        refreshNearbyRequests()
    }

    fun clearNearbyFilters() {
        _filterState.update { it.copy(selectedBloodGroup = null, locationQuery = "") }
        refreshNearbyRequests()
    }

    fun refreshNearbyRequests() {
        val current = _filterState.value
        scope.launch {
            _filterState.update { it.copy(isLoading = true) }
            bloodRequestRepository.refreshNearbyRequests(
                bloodGroup = current.selectedBloodGroup,
                locationQuery = current.locationQuery
            ).onFailure { err ->
                _errorMessage.value = err.message ?: "Unable to load nearby requests."
            }
            _filterState.update { it.copy(isLoading = false) }
        }
    }

    fun openRequestDetail(requestId: String) {
        _selectedRequestId.value = requestId
        _coordinationState.value = CoordinationUiState()
        scope.launch {
            val isMine = requests.value.any { it.id == requestId }
            val isKnown = isMine ||
                matchedRequests.value.any { it.id == requestId } ||
                nearbyRequests.value.any { it.id == requestId }
            if (!isKnown) {
                bloodRequestRepository.loadRequest(requestId)
                    .onSuccess { _directlyLoadedRequest.value = it }
                    .onFailure { err ->
                        _coordinationState.update {
                            it.copy(errorMessage = err.message ?: "Unable to open this request.")
                        }
                    }
            }
            bloodRequestRepository.refreshRequestUpdates(requestId)
            if (isMine) {
                bloodRequestRepository.refreshDonorResponses(requestId)
            }
        }
    }

    fun closeRequestDetail() {
        _selectedRequestId.value = null
        _directlyLoadedRequest.value = null
    }

    fun onResponseStatusChange(status: DonorResponseStatus) {
        _coordinationState.update { it.copy(responseStatus = status, errorMessage = null, feedbackMessage = null) }
    }

    fun onUnitsCommittedChange(value: String) {
        _coordinationState.update { it.copy(unitsCommittedText = value, errorMessage = null, feedbackMessage = null) }
    }

    fun onResponseMessageChange(value: String) {
        _coordinationState.update { it.copy(responseMessage = value, errorMessage = null, feedbackMessage = null) }
    }

    fun submitDonorResponse(requestId: String) {
        val current = _coordinationState.value
        val units = if (current.responseStatus == DonorResponseStatus.DECLINED) {
            0
        } else {
            val error = Validators.validateDonationUnits(current.unitsCommittedText)
            if (error != null) {
                _coordinationState.update { it.copy(errorMessage = error) }
                return
            }
            current.unitsCommittedText.trim().toInt()
        }

        _coordinationState.update { it.copy(isSubmitting = true, errorMessage = null, feedbackMessage = null) }
        scope.launch {
            bloodRequestRepository.respondToRequest(
                requestId = requestId,
                status = current.responseStatus,
                unitsCommitted = units,
                message = current.responseMessage
            ).fold(
                onSuccess = {
                    _coordinationState.update {
                        it.copy(
                            isSubmitting = false,
                            responseMessage = "",
                            feedbackMessage = "Response recorded (${current.responseStatus.displayName})."
                        )
                    }
                    bloodRequestRepository.refreshMatchedRequests()
                },
                onFailure = { err ->
                    _coordinationState.update {
                        it.copy(
                            isSubmitting = false,
                            errorMessage = err.message ?: "Unable to submit donor response."
                        )
                    }
                }
            )
        }
    }

    fun onProgressTitleChange(value: String) {
        _coordinationState.update { it.copy(progressTitle = value, errorMessage = null, feedbackMessage = null) }
    }

    fun onProgressDescriptionChange(value: String) {
        _coordinationState.update { it.copy(progressDescription = value, errorMessage = null, feedbackMessage = null) }
    }

    fun onProgressStatusChange(status: RequestStatus?) {
        _coordinationState.update { it.copy(progressStatus = status) }
    }

    fun onFlagReasonChange(reason: RequestFlagReason) {
        _coordinationState.update { it.copy(flagReason = reason, errorMessage = null, feedbackMessage = null) }
    }

    fun onFlagDetailsChange(details: String) {
        _coordinationState.update { it.copy(flagDetails = details, errorMessage = null, feedbackMessage = null) }
    }

    fun submitFlagRequest(requestId: String) {
        val current = _coordinationState.value
        _coordinationState.update { it.copy(isFlagging = true, errorMessage = null, feedbackMessage = null) }
        scope.launch {
            bloodRequestRepository.flagRequest(
                requestId = requestId,
                reason = current.flagReason,
                details = current.flagDetails
            ).fold(
                onSuccess = {
                    _coordinationState.update {
                        it.copy(
                            isFlagging = false,
                            flagDetails = "",
                            feedbackMessage = "Request flagged for verification review. Thank you for keeping RedHope safe."
                        )
                    }
                },
                onFailure = { err ->
                    _coordinationState.update {
                        it.copy(
                            isFlagging = false,
                            errorMessage = err.message ?: "Unable to flag request."
                        )
                    }
                }
            )
        }
    }

    fun submitProgressUpdate(requestId: String) {
        val current = _coordinationState.value
        val titleErr = Validators.validateMinLength(current.progressTitle, 2, "Update title")
        val descErr = Validators.validateMinLength(current.progressDescription, 3, "Update details")
        if (titleErr != null || descErr != null) {
            _coordinationState.update { it.copy(errorMessage = titleErr ?: descErr) }
            return
        }

        _coordinationState.update { it.copy(isSubmitting = true, errorMessage = null, feedbackMessage = null) }
        scope.launch {
            bloodRequestRepository.addProgressUpdate(
                requestId = requestId,
                title = current.progressTitle,
                description = current.progressDescription,
                newStatus = current.progressStatus
            ).fold(
                onSuccess = {
                    _coordinationState.update {
                        it.copy(
                            isSubmitting = false,
                            progressTitle = "",
                            progressDescription = "",
                            progressStatus = null,
                            feedbackMessage = "Progress update posted."
                        )
                    }
                },
                onFailure = { err ->
                    _coordinationState.update {
                        it.copy(
                            isSubmitting = false,
                            errorMessage = err.message ?: "Unable to post update."
                        )
                    }
                }
            )
        }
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

    fun prefillFromExtracted(extracted: ExtractedBloodRequest) {
        _formState.update { current ->
            current.copy(
                patientName = extracted.patientName.ifBlank { current.patientName },
                bloodGroup = extracted.bloodGroup ?: current.bloodGroup,
                unitsText = extracted.unitsNeeded.toString(),
                hospitalName = extracted.hospitalName.ifBlank { current.hospitalName },
                address = extracted.address.ifBlank { current.address },
                city = extracted.city.ifBlank { current.city },
                state = extracted.state.ifBlank { current.state },
                contactPhone = extracted.contactPhone.ifBlank { current.contactPhone },
                urgency = extracted.urgency,
                notes = extracted.notes.ifBlank { current.notes },
                quickFillSummary = extracted.confidenceSummary.ifBlank { null },
                patientNameError = null,
                unitsError = null,
                addressError = null,
                cityError = null,
                contactPhoneError = null,
                submitError = null
            )
        }
    }

    fun onQuickFillPromptChange(value: String) {
        _formState.update { it.copy(quickFillPrompt = value) }
    }

    fun extractQuickFillWithJyoti() {
        val raw = _formState.value.quickFillPrompt.trim()
        if (raw.isEmpty()) return
        val extracted = JyotiNlpParser.extractBloodRequest(raw)
        prefillFromExtracted(extracted)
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
