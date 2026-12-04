package com.redhope.app.ui.feature.search

import com.redhope.app.domain.jyoti.JyotiNlpParser
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.repository.OrganizationRepository
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class SearchUiState(
    val selectedBloodGroup: BloodGroup? = null,
    val locationQuery: String = "",
    val latitude: Double? = null,
    val longitude: Double? = null,
    val isUsingLiveLocation: Boolean = false,
    val isDetectingLocation: Boolean = false,
    val naturalLanguageQuery: String = "",
    val naturalLanguageInterpretation: String? = null,
    val organizations: List<Organization> = emptyList(),
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val selectedOrganization: Organization? = null
)

class SearchViewModel(
    private val organizationRepository: OrganizationRepository,
    dispatcher: CoroutineDispatcher = Dispatchers.Main.immediate
) {
    private val scope = CoroutineScope(SupervisorJob() + dispatcher)

    private val _uiState = MutableStateFlow(SearchUiState(isLoading = true))
    val uiState: StateFlow<SearchUiState> = _uiState.asStateFlow()

    init {
        refreshSearch()
    }

    fun onBloodGroupSelected(bloodGroup: BloodGroup?) {
        _uiState.update { it.copy(selectedBloodGroup = bloodGroup) }
        refreshSearch()
    }

    fun onLocationQueryChange(query: String) {
        _uiState.update {
            it.copy(
                locationQuery = query,
                isUsingLiveLocation = false,
                latitude = null,
                longitude = null
            )
        }
        refreshSearch()
    }

    fun onLocationDetecting(detecting: Boolean) {
        _uiState.update { it.copy(isDetectingLocation = detecting, errorMessage = null) }
    }

    fun onUseLiveLocation(latitude: Double, longitude: Double, city: String?) {
        _uiState.update {
            it.copy(
                locationQuery = city?.takeIf { c -> c.isNotBlank() } ?: it.locationQuery,
                latitude = latitude,
                longitude = longitude,
                isUsingLiveLocation = true,
                isDetectingLocation = false,
                errorMessage = null
            )
        }
        refreshSearch()
    }

    fun onClearLiveLocation() {
        _uiState.update {
            it.copy(
                latitude = null,
                longitude = null,
                isUsingLiveLocation = false,
                isDetectingLocation = false
            )
        }
        refreshSearch()
    }

    fun onLocationError(message: String) {
        _uiState.update {
            it.copy(
                isDetectingLocation = false,
                errorMessage = message
            )
        }
    }

    fun onNaturalLanguageQueryChange(query: String) {
        _uiState.update { it.copy(naturalLanguageQuery = query) }
    }

    fun applyNaturalLanguageSearch() {
        val raw = _uiState.value.naturalLanguageQuery.trim()
        if (raw.isEmpty()) return
        val parsed = JyotiNlpParser.parseSearchQuery(raw)
        _uiState.update {
            it.copy(
                selectedBloodGroup = parsed.bloodGroup,
                locationQuery = parsed.locationQuery,
                naturalLanguageInterpretation = parsed.interpretationSummary
            )
        }
        refreshSearch()
    }

    fun applyFilters(bloodGroup: BloodGroup?, locationQuery: String) {
        _uiState.update {
            it.copy(
                selectedBloodGroup = bloodGroup,
                locationQuery = locationQuery,
                naturalLanguageInterpretation = null
            )
        }
        refreshSearch()
    }

    fun clearFilters() {
        _uiState.update {
            it.copy(
                selectedBloodGroup = null,
                locationQuery = "",
                latitude = null,
                longitude = null,
                isUsingLiveLocation = false,
                naturalLanguageQuery = "",
                naturalLanguageInterpretation = null
            )
        }
        refreshSearch()
    }

    fun refreshSearch() {
        val current = _uiState.value
        _uiState.update { it.copy(isLoading = true, errorMessage = null) }
        scope.launch {
            runCatching {
                organizationRepository.searchOrganizations(
                    bloodGroup = current.selectedBloodGroup,
                    locationQuery = current.locationQuery,
                    latitude = if (current.isUsingLiveLocation) current.latitude else null,
                    longitude = if (current.isUsingLiveLocation) current.longitude else null
                )
            }.fold(
                onSuccess = { results ->
                    _uiState.update {
                        it.copy(
                            organizations = results,
                            isLoading = false,
                            errorMessage = null
                        )
                    }
                },
                onFailure = { err ->
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            errorMessage = err.message ?: "Unable to load organizations."
                        )
                    }
                }
            )
        }
    }

    fun openOrganization(organizationId: String) {
        scope.launch {
            runCatching {
                organizationRepository.getOrganizationById(organizationId)
            }.fold(
                onSuccess = { organization ->
                    _uiState.update { it.copy(selectedOrganization = organization) }
                },
                onFailure = { err ->
                    _uiState.update {
                        it.copy(errorMessage = err.message ?: "Unable to load organization details.")
                    }
                }
            )
        }
    }

    fun closeOrganization() {
        _uiState.update { it.copy(selectedOrganization = null) }
    }
}
