package com.redhope.app.ui.feature.community

import com.redhope.app.domain.jyoti.JyotiAssistantEngine
import com.redhope.app.domain.model.AwarenessEngine
import com.redhope.app.domain.model.CampRecommendation
import com.redhope.app.domain.model.CommunityCampaign
import com.redhope.app.domain.model.DonationCamp
import com.redhope.app.domain.model.JyotiUserContext
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.PersonalizedAwareness
import com.redhope.app.domain.model.RegionalInitiative
import com.redhope.app.domain.model.VolunteerRole
import com.redhope.app.domain.repository.CommunityRepository
import com.redhope.app.domain.repository.EcosystemRepository
import com.redhope.app.domain.repository.NotificationRepository
import com.redhope.app.domain.repository.ProfileRepository
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class CommunityTab(val label: String) {
    CAMPS("Donation Camps"),
    CAMPAIGNS("Campaigns"),
    INITIATIVES("Initiatives")
}

data class CommunityUiState(
    val activeTab: CommunityTab = CommunityTab.CAMPS,
    val locationQuery: String = "",
    val ruralOnly: Boolean = false,
    val isLoading: Boolean = false,
    val feedbackMessage: String? = null,
    val errorMessage: String? = null,
    val recommendedCamps: List<CampRecommendation> = emptyList(),
    val personalizedAwareness: List<PersonalizedAwareness> = emptyList()
)

class CommunityViewModel(
    private val communityRepository: CommunityRepository,
    private val notificationRepository: NotificationRepository,
    dispatcher: CoroutineDispatcher = Dispatchers.Main.immediate,
    private val profileRepository: ProfileRepository? = null,
    private val ecosystemRepository: EcosystemRepository? = null
) {
    private val scope = CoroutineScope(SupervisorJob() + dispatcher)

    val camps: StateFlow<List<DonationCamp>> = communityRepository.camps
    val campaigns: StateFlow<List<CommunityCampaign>> = communityRepository.campaigns
    val initiatives: StateFlow<List<RegionalInitiative>> =
        ecosystemRepository?.initiatives ?: MutableStateFlow(emptyList())

    private val _uiState = MutableStateFlow(CommunityUiState())
    val uiState: StateFlow<CommunityUiState> = _uiState.asStateFlow()

    init {
        refresh()
        scope.launch {
            camps.collect { campList ->
                val profile = profileRepository?.profile?.value
                val context = JyotiUserContext(
                    userCity = profile?.city.orEmpty(),
                    userBloodGroup = profile?.bloodGroup
                )
                _uiState.update {
                    it.copy(
                        recommendedCamps = JyotiAssistantEngine.recommendCamps(campList, context).take(2)
                    )
                }
            }
        }
        scope.launch {
            campaigns.collect { campaignList ->
                val profile = profileRepository?.profile?.value
                _uiState.update {
                    it.copy(
                        personalizedAwareness = AwarenessEngine.buildRecommendations(
                            userCity = profile?.city.orEmpty(),
                            userBloodGroup = profile?.bloodGroup,
                            isEligible = profile?.donorRegistration?.isAvailable ?: true,
                            campaigns = campaignList
                        )
                    )
                }
            }
        }
    }

    fun selectTab(tab: CommunityTab) {
        _uiState.update { it.copy(activeTab = tab, feedbackMessage = null, errorMessage = null) }
    }

    fun toggleRuralOnly() {
        _uiState.update { it.copy(ruralOnly = !it.ruralOnly) }
    }

    fun volunteerForInitiative(initiativeId: String, role: VolunteerRole) {
        val repo = ecosystemRepository ?: return
        scope.launch {
            repo.volunteerForInitiative(initiativeId, role).fold(
                onSuccess = { item ->
                    _uiState.update {
                        it.copy(feedbackMessage = "Joined ${item.title} as ${role.displayName}.")
                    }
                },
                onFailure = { err ->
                    _uiState.update {
                        it.copy(errorMessage = err.message ?: "Unable to join volunteer team.")
                    }
                }
            )
        }
    }

    fun leaveInitiativeVolunteer(initiativeId: String) {
        val repo = ecosystemRepository ?: return
        scope.launch {
            repo.leaveInitiativeVolunteer(initiativeId).fold(
                onSuccess = { item ->
                    _uiState.update {
                        it.copy(feedbackMessage = "Updated volunteer status for ${item.title}.")
                    }
                },
                onFailure = { err ->
                    _uiState.update {
                        it.copy(errorMessage = err.message ?: "Unable to update volunteer status.")
                    }
                }
            )
        }
    }

    fun onLocationQueryChange(query: String) {
        _uiState.update { it.copy(locationQuery = query) }
        refresh()
    }

    fun refresh() {
        val query = _uiState.value.locationQuery
        scope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            communityRepository.refreshCommunity(query).onFailure { err ->
                _uiState.update { it.copy(errorMessage = err.message ?: "Unable to load community events.") }
            }
            _uiState.update { it.copy(isLoading = false) }
        }
    }

    fun registerForCamp(campId: String) {
        scope.launch {
            communityRepository.registerForCamp(campId).fold(
                onSuccess = { camp ->
                    _uiState.update {
                        it.copy(feedbackMessage = "Registered for ${camp.title} on ${camp.dateLabel}.")
                    }
                },
                onFailure = { err ->
                    _uiState.update { it.copy(errorMessage = err.message ?: "Unable to register for camp.") }
                }
            )
        }
    }

    fun cancelCampRegistration(campId: String) {
        scope.launch {
            communityRepository.cancelCampRegistration(campId).fold(
                onSuccess = { camp ->
                    _uiState.update {
                        it.copy(feedbackMessage = "Registration cancelled for ${camp.title}.")
                    }
                },
                onFailure = { err ->
                    _uiState.update { it.copy(errorMessage = err.message ?: "Unable to cancel registration.") }
                }
            )
        }
    }

    fun toggleCampReminder(campId: String, enabled: Boolean) {
        scope.launch {
            communityRepository.toggleCampReminder(campId, enabled).fold(
                onSuccess = { camp ->
                    if (enabled) {
                        notificationRepository.recordLocalReminder(
                            title = "Camp Reminder: ${camp.title}",
                            message = "${camp.dateLabel} (${camp.timeWindow}) at ${camp.address}, ${camp.city}.",
                            category = NotificationCategory.CAMP_REMINDER
                        )
                    }
                    _uiState.update {
                        it.copy(
                            feedbackMessage = if (enabled) {
                                "Reminder set for ${camp.title}."
                            } else {
                                "Reminder removed for ${camp.title}."
                            }
                        )
                    }
                },
                onFailure = { err ->
                    _uiState.update { it.copy(errorMessage = err.message ?: "Unable to update reminder.") }
                }
            )
        }
    }

    fun joinCampaign(campaignId: String) {
        scope.launch {
            communityRepository.joinCampaign(campaignId).fold(
                onSuccess = { campaign ->
                    _uiState.update {
                        it.copy(
                            feedbackMessage = if (campaign.isJoined) {
                                "Joined campaign: ${campaign.title}."
                            } else {
                                "Left campaign: ${campaign.title}."
                            }
                        )
                    }
                },
                onFailure = { err ->
                    _uiState.update { it.copy(errorMessage = err.message ?: "Unable to update campaign.") }
                }
            )
        }
    }
}
