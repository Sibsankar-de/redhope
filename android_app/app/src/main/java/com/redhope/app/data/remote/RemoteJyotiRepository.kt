package com.redhope.app.data.remote

import com.redhope.app.data.local.LocalJyotiStore
import com.redhope.app.data.remote.dto.JyotiChatRequestDto
import com.redhope.app.data.remote.dto.JyotiChatResponseDto
import com.redhope.app.domain.jyoti.JyotiAssistantEngine
import com.redhope.app.domain.jyoti.JyotiKnowledgeBase
import com.redhope.app.domain.jyoti.JyotiNlpParser
import com.redhope.app.domain.model.ExtractedBloodRequest
import com.redhope.app.domain.model.JyotiActionChip
import com.redhope.app.domain.model.JyotiIntent
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.JyotiMessage
import com.redhope.app.domain.model.JyotiNavigationTarget
import com.redhope.app.domain.model.JyotiUserContext
import com.redhope.app.domain.model.NaturalLanguageSearchQuery
import com.redhope.app.domain.repository.CommunityRepository
import com.redhope.app.domain.repository.JyotiRepository
import com.redhope.app.domain.repository.OrganizationRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.serialization.encodeToString
import java.io.IOException
import java.util.UUID

class RemoteJyotiRepository(
    private val apiClient: ApiClient,
    private val organizationRepository: OrganizationRepository,
    private val communityRepository: CommunityRepository,
    private val localStore: LocalJyotiStore? = null
) : JyotiRepository {

    private val _language = MutableStateFlow(localStore?.loadLanguage() ?: JyotiLanguage.ENGLISH)
    override val language: StateFlow<JyotiLanguage> = _language.asStateFlow()

    private val _messages = MutableStateFlow(localStore?.loadMessages().orEmpty())
    override val messages: StateFlow<List<JyotiMessage>> = _messages.asStateFlow()

    private var activeConversationId: String? = localStore?.loadConversationId()

    override suspend fun setLanguage(language: JyotiLanguage) {
        _language.value = language
        localStore?.saveLanguage(language)
    }

    override suspend fun seedWelcomeIfEmpty(userContext: JyotiUserContext) {
        if (_messages.value.isNotEmpty()) return
        val lang = _language.value
        val welcome = JyotiMessage(
            id = UUID.randomUUID().toString(),
            isFromUser = false,
            text = JyotiKnowledgeBase.welcomeMessage(lang, userContext.userName),
            timestampLabel = "Now",
            language = lang,
            intent = JyotiIntent.GENERAL_HELP,
            isDisclaimerVisible = true
        )
        _messages.value = listOf(welcome)
        localStore?.saveMessages(_messages.value)
    }

    override suspend fun sendMessage(
        text: String,
        userContext: JyotiUserContext
    ): Result<JyotiMessage> {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) {
            return Result.failure(IllegalArgumentException("Message cannot be empty"))
        }

        val currentLang = _language.value
        val userMessage = JyotiMessage(
            id = UUID.randomUUID().toString(),
            isFromUser = true,
            text = trimmed,
            timestampLabel = "Just now",
            language = currentLang
        )
        _messages.update { it + userMessage }

        val organizations = runCatching {
            organizationRepository.searchOrganizations(bloodGroup = null, locationQuery = "")
        }.getOrElse { emptyList() }
        val camps = communityRepository.camps.value

        val localReply = JyotiAssistantEngine.generateReply(
            query = trimmed,
            language = currentLang,
            userContext = userContext,
            organizations = organizations,
            camps = camps
        )

        val remoteResult = runCatching {
            val payload = apiClient.json.encodeToString(
                JyotiChatRequestDto(
                    conversationId = activeConversationId,
                    message = trimmed,
                    language = currentLang.code,
                    city = userContext.userCity.ifBlank { null }
                )
            )
            val raw = apiClient.post("/api/v1/ai/chat", payload)
            val dto = apiClient.json.decodeFromString<JyotiChatResponseDto>(raw)
            if (!dto.conversationId.isNullOrBlank()) {
                activeConversationId = dto.conversationId
                localStore?.saveConversationId(dto.conversationId)
            }

            val resolvedIntent = mapBackendIntent(dto.intent) ?: localReply.intent
            val remoteAction = mapNavigationAction(dto.navigationTarget)
            val mergedActions = if (remoteAction != null && localReply.actions.none { it.target == remoteAction.target }) {
                listOf(remoteAction) + localReply.actions
            } else {
                localReply.actions
            }

            localReply.copy(
                id = dto.messageId?.takeIf { it.isNotBlank() } ?: localReply.id,
                text = dto.reply.ifBlank { localReply.text },
                intent = resolvedIntent,
                actions = mergedActions,
                isDisclaimerVisible = !dto.disclaimer.isNullOrBlank() || localReply.isDisclaimerVisible
            )
        }

        val finalReply = remoteResult.getOrElse { error ->
            if (isFallbackEligible(error)) {
                localReply
            } else {
                return Result.failure(error)
            }
        }

        _messages.update { it + finalReply }
        localStore?.saveMessages(_messages.value)
        return Result.success(finalReply)
    }

    override suspend fun clearConversation(userContext: JyotiUserContext) {
        activeConversationId = null
        localStore?.clearMessages()
        _messages.value = emptyList()
        seedWelcomeIfEmpty(userContext)
    }

    override fun parseNaturalLanguageSearch(query: String): NaturalLanguageSearchQuery =
        JyotiNlpParser.parseSearchQuery(query)

    override fun extractRequestDetails(
        text: String,
        fallbackCity: String,
        fallbackPhone: String
    ): ExtractedBloodRequest =
        JyotiNlpParser.extractBloodRequest(text, fallbackCity, fallbackPhone)

    private fun mapBackendIntent(rawIntent: String?): JyotiIntent? = when (rawIntent?.uppercase()) {
        "BLOOD_SEARCH" -> JyotiIntent.BLOOD_SEARCH
        "ORG_DISCOVERY" -> JyotiIntent.ORGANIZATION_DISCOVERY
        "CAMP_DISCOVERY" -> JyotiIntent.CAMP_DISCOVERY
        "CREATE_REQUEST" -> JyotiIntent.EMERGENCY_REQUEST
        "NAVIGATION" -> JyotiIntent.PLATFORM_NAVIGATION
        "GUIDANCE" -> JyotiIntent.GENERAL_HELP
        "FAQ" -> JyotiIntent.DONATION_FAQ
        else -> null
    }

    private fun mapNavigationAction(target: String?): JyotiActionChip? = when (target?.lowercase()) {
        "search" -> JyotiActionChip("Search Blood", JyotiNavigationTarget.Search())
        "create_request" -> JyotiActionChip("Create Request", JyotiNavigationTarget.CreateRequest())
        "community" -> JyotiActionChip("Donation Camps", JyotiNavigationTarget.Community())
        "donor_hub" -> JyotiActionChip("Donor Hub", JyotiNavigationTarget.DonorHub)
        "requests" -> JyotiActionChip("Track Requests", JyotiNavigationTarget.Requests)
        "notifications" -> JyotiActionChip("Notifications", JyotiNavigationTarget.Notifications)
        "profile" -> JyotiActionChip("Profile", JyotiNavigationTarget.Profile)
        else -> null
    }

    private fun isFallbackEligible(error: Throwable): Boolean =
        (error is ApiException && error.statusCode in setOf(404, 405, 501)) || error is IOException
}
