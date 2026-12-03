package com.redhope.app.ui.feature.jyoti

import com.redhope.app.domain.jyoti.JyotiAssistantEngine
import com.redhope.app.domain.jyoti.JyotiKnowledgeBase
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.ContextualInsight
import com.redhope.app.domain.model.DonationCamp
import com.redhope.app.domain.model.JyotiConversationSummary
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.JyotiMessage
import com.redhope.app.domain.model.JyotiUserContext
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.repository.CommunityRepository
import com.redhope.app.domain.repository.DonorNetworkRepository
import com.redhope.app.domain.repository.JyotiRepository
import com.redhope.app.domain.repository.NotificationRepository
import com.redhope.app.domain.repository.ProfileRepository
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class JyotiUiState(
    val messages: List<JyotiMessage> = emptyList(),
    val conversations: List<JyotiConversationSummary> = emptyList(),
    val activeConversationId: String? = null,
    val language: JyotiLanguage = JyotiLanguage.ENGLISH,
    val inputText: String = "",
    val isProcessing: Boolean = false,
    val quickPrompts: List<String> = JyotiKnowledgeBase.quickPrompts(JyotiLanguage.ENGLISH),
    val contextualInsights: List<ContextualInsight> = emptyList(),
    val errorMessage: String? = null
)

class JyotiViewModel(
    private val jyotiRepository: JyotiRepository,
    private val profileRepository: ProfileRepository,
    private val donorNetworkRepository: DonorNetworkRepository,
    private val communityRepository: CommunityRepository,
    private val bloodRequestRepository: BloodRequestRepository,
    private val notificationRepository: NotificationRepository,
    dispatcher: CoroutineDispatcher = Dispatchers.Main.immediate
) {
    private val scope = CoroutineScope(SupervisorJob() + dispatcher)
    private val inputText = MutableStateFlow("")
    private val isProcessing = MutableStateFlow(false)
    private val errorMessage = MutableStateFlow<String?>(null)
    private val currentScreen = MutableStateFlow("search")

    val uiState: StateFlow<JyotiUiState> = combine(
        jyotiRepository.messages,
        jyotiRepository.conversations,
        jyotiRepository.activeConversationId,
        jyotiRepository.language,
        inputText,
        isProcessing,
        errorMessage
    ) { values ->
        @Suppress("UNCHECKED_CAST")
        val messages = values[0] as List<JyotiMessage>
        @Suppress("UNCHECKED_CAST")
        val conversations = values[1] as List<JyotiConversationSummary>
        val activeId = values[2] as String?
        val language = values[3] as JyotiLanguage
        val input = values[4] as String
        val processing = values[5] as Boolean
        val err = values[6] as String?

        val ctx = currentUserContext()
        val insights = JyotiAssistantEngine.buildContextualInsights(
            userContext = ctx,
            camps = communityRepository.camps.value,
            requests = bloodRequestRepository.requests.value
        )
        JyotiUiState(
            messages = messages,
            conversations = conversations,
            activeConversationId = activeId,
            language = language,
            inputText = input,
            isProcessing = processing,
            quickPrompts = JyotiKnowledgeBase.quickPrompts(language),
            contextualInsights = insights,
            errorMessage = err
        )
    }.stateIn(
        scope = scope,
        started = SharingStarted.Eagerly,
        initialValue = JyotiUiState()
    )

    init {
        scope.launch {
            jyotiRepository.seedWelcomeIfEmpty(currentUserContext())
            jyotiRepository.refreshConversations()
        }
    }

    fun setCurrentScreen(screen: String) {
        currentScreen.value = screen
    }

    fun onInputChange(value: String) {
        inputText.value = value
        errorMessage.value = null
    }

    fun onLanguageSelected(language: JyotiLanguage) {
        scope.launch {
            jyotiRepository.setLanguage(language)
        }
    }

    fun sendQuickPrompt(prompt: String) {
        inputText.value = prompt
        sendMessage()
    }

    fun sendMessage() {
        val text = inputText.value.trim()
        if (text.isEmpty() || isProcessing.value) return

        inputText.value = ""
        isProcessing.value = true
        errorMessage.value = null

        scope.launch {
            jyotiRepository.sendMessage(text, currentUserContext()).onFailure { err ->
                errorMessage.value = err.message ?: "Jyoti could not process your message."
            }
            isProcessing.value = false
        }
    }

    fun clearConversation() {
        scope.launch {
            jyotiRepository.clearConversation(currentUserContext())
        }
    }

    fun refreshConversations() {
        scope.launch {
            jyotiRepository.refreshConversations()
        }
    }

    fun selectConversation(conversationId: String) {
        isProcessing.value = true
        errorMessage.value = null
        scope.launch {
            jyotiRepository.selectConversation(conversationId).onFailure { err ->
                errorMessage.value = err.message ?: "Unable to load conversation."
            }
            isProcessing.value = false
        }
    }

    fun deleteConversation(conversationId: String) {
        scope.launch {
            jyotiRepository.deleteConversation(conversationId).onFailure { err ->
                errorMessage.value = err.message ?: "Unable to delete conversation."
            }
        }
    }

    private fun currentUserContext(): JyotiUserContext {
        val profile = profileRepository.profile.value
        val stats = donorNetworkRepository.donorStats.value
        val notifications = notificationRepository.notifications.value
        val requests = bloodRequestRepository.requests.value
        return JyotiUserContext(
            userName = profile?.fullName.orEmpty(),
            userCity = profile?.city.orEmpty(),
            userBloodGroup = profile?.bloodGroup,
            isDonorAvailable = profile?.donorRegistration?.isAvailable == true,
            daysUntilEligible = stats.daysUntilEligible,
            unreadNotificationsCount = notifications.count { !it.isRead },
            activeRequestsCount = requests.size,
            currentScreen = currentScreen.value
        )
    }
}
