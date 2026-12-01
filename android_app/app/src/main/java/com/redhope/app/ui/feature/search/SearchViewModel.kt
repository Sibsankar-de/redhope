package com.redhope.app.ui.feature.search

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
    val organizations: List<Organization> = emptyList(),
    val isLoading: Boolean = false,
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
        _uiState.update { it.copy(locationQuery = query) }
        refreshSearch()
    }

    fun clearFilters() {
        _uiState.update { it.copy(selectedBloodGroup = null, locationQuery = "") }
        refreshSearch()
    }

    fun openOrganization(organizationId: String) {
        scope.launch {
            val organization = organizationRepository.getOrganizationById(organizationId)
            _uiState.update { it.copy(selectedOrganization = organization) }
        }
    }

    fun closeOrganization() {
        _uiState.update { it.copy(selectedOrganization = null) }
    }

    private fun refreshSearch() {
        val current = _uiState.value
        scope.launch {
            val results = organizationRepository.searchOrganizations(
                bloodGroup = current.selectedBloodGroup,
                locationQuery = current.locationQuery
            )
            _uiState.update {
                it.copy(
                    organizations = results,
                    isLoading = false
                )
            }
        }
    }
}
