package com.redhope.app.ui.feature.ecosystem

import com.redhope.app.domain.model.CommunityFeedback
import com.redhope.app.domain.model.EcosystemPartner
import com.redhope.app.domain.model.EcosystemPreferences
import com.redhope.app.domain.model.FeedbackTargetType
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.PartnerCategory
import com.redhope.app.domain.model.RegionalInitiative
import com.redhope.app.domain.model.SubmitFeedbackInput
import com.redhope.app.domain.model.ThemeMode
import com.redhope.app.domain.model.VolunteerRole
import com.redhope.app.domain.repository.EcosystemRepository
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class EcosystemUiState(
    val selectedCategory: PartnerCategory? = null,
    val regionQuery: String = "",
    val ruralOnly: Boolean = false,
    val feedbackTargetType: FeedbackTargetType = FeedbackTargetType.PLATFORM,
    val feedbackTargetId: String = "platform",
    val feedbackTargetName: String = "RedHope Platform",
    val feedbackRating: Int = 5,
    val feedbackComment: String = "",
    val isSubmittingFeedback: Boolean = false,
    val feedbackMessage: String? = null,
    val errorMessage: String? = null
)

class EcosystemViewModel(
    private val ecosystemRepository: EcosystemRepository,
    dispatcher: CoroutineDispatcher = Dispatchers.Main.immediate
) {
    private val scope = CoroutineScope(SupervisorJob() + dispatcher)

    val partners: StateFlow<List<EcosystemPartner>> = ecosystemRepository.partners
    val initiatives: StateFlow<List<RegionalInitiative>> = ecosystemRepository.initiatives
    val feedbackList: StateFlow<List<CommunityFeedback>> = ecosystemRepository.feedbackList
    val preferences: StateFlow<EcosystemPreferences> = ecosystemRepository.preferences

    private val _uiState = MutableStateFlow(EcosystemUiState())
    val uiState: StateFlow<EcosystemUiState> = _uiState.asStateFlow()

    init {
        refresh()
    }

    fun selectCategory(category: PartnerCategory?) {
        _uiState.update { it.copy(selectedCategory = category, feedbackMessage = null, errorMessage = null) }
        refresh()
    }

    fun onRegionQueryChange(query: String) {
        _uiState.update { it.copy(regionQuery = query) }
        refresh()
    }

    fun toggleRuralOnly() {
        _uiState.update { it.copy(ruralOnly = !it.ruralOnly) }
    }

    fun refresh() {
        val current = _uiState.value
        scope.launch {
            ecosystemRepository.refreshEcosystem(
                regionQuery = current.regionQuery,
                category = current.selectedCategory
            ).onFailure { err ->
                _uiState.update { it.copy(errorMessage = err.message ?: "Unable to load ecosystem partners.") }
            }
        }
    }

    fun volunteerForInitiative(initiativeId: String, role: VolunteerRole) {
        scope.launch {
            ecosystemRepository.volunteerForInitiative(initiativeId, role).fold(
                onSuccess = { item ->
                    _uiState.update {
                        it.copy(feedbackMessage = "Volunteering as ${role.displayName} for ${item.title}.")
                    }
                },
                onFailure = { err ->
                    _uiState.update { it.copy(errorMessage = err.message ?: "Unable to join volunteer team.") }
                }
            )
        }
    }

    fun leaveInitiativeVolunteer(initiativeId: String) {
        scope.launch {
            ecosystemRepository.leaveInitiativeVolunteer(initiativeId).fold(
                onSuccess = { item ->
                    _uiState.update {
                        it.copy(feedbackMessage = "Volunteer registration updated for ${item.title}.")
                    }
                },
                onFailure = { err ->
                    _uiState.update { it.copy(errorMessage = err.message ?: "Unable to update volunteer status.") }
                }
            )
        }
    }

    fun setFeedbackTarget(type: FeedbackTargetType, id: String, name: String) {
        _uiState.update {
            it.copy(
                feedbackTargetType = type,
                feedbackTargetId = id,
                feedbackTargetName = name,
                feedbackMessage = null,
                errorMessage = null
            )
        }
    }

    fun onFeedbackRatingChange(rating: Int) {
        _uiState.update { it.copy(feedbackRating = rating.coerceIn(1, 5), errorMessage = null) }
    }

    fun onFeedbackCommentChange(comment: String) {
        _uiState.update { it.copy(feedbackComment = comment, errorMessage = null, feedbackMessage = null) }
    }

    fun submitFeedback() {
        val current = _uiState.value
        if (current.feedbackComment.trim().length < 4) {
            _uiState.update { it.copy(errorMessage = "Please share at least a few words of feedback.") }
            return
        }
        _uiState.update { it.copy(isSubmittingFeedback = true, errorMessage = null, feedbackMessage = null) }
        scope.launch {
            ecosystemRepository.submitFeedback(
                SubmitFeedbackInput(
                    targetType = current.feedbackTargetType,
                    targetId = current.feedbackTargetId,
                    targetName = current.feedbackTargetName,
                    rating = current.feedbackRating,
                    comment = current.feedbackComment
                )
            ).fold(
                onSuccess = {
                    _uiState.update {
                        it.copy(
                            isSubmittingFeedback = false,
                            feedbackComment = "",
                            feedbackMessage = "Thank you! Community feedback recorded for ${current.feedbackTargetName}."
                        )
                    }
                },
                onFailure = { err ->
                    _uiState.update {
                        it.copy(
                            isSubmittingFeedback = false,
                            errorMessage = err.message ?: "Unable to submit feedback."
                        )
                    }
                }
            )
        }
    }

    fun updateRuralLowBandwidthMode(enabled: Boolean) {
        val updated = preferences.value.copy(ruralLowBandwidthMode = enabled)
        savePreferences(updated)
    }

    fun updateHighContrastAccessibility(enabled: Boolean) {
        val updated = preferences.value.copy(highContrastAccessibility = enabled)
        savePreferences(updated)
    }

    fun updatePreferredLanguage(language: JyotiLanguage) {
        val updated = preferences.value.copy(preferredLanguage = language)
        savePreferences(updated)
    }

    fun updateDefaultJyotiLanguage(language: JyotiLanguage?) {
        val updated = preferences.value.copy(defaultJyotiLanguage = language)
        savePreferences(updated)
    }

    fun updateThemeMode(themeMode: ThemeMode) {
        val updated = preferences.value.copy(themeMode = themeMode)
        savePreferences(updated)
    }

    private fun savePreferences(updated: EcosystemPreferences) {
        scope.launch {
            ecosystemRepository.updatePreferences(updated).onSuccess {
                _uiState.update {
                    it.copy(feedbackMessage = "Accessibility & regional settings updated.")
                }
            }
        }
    }
}
