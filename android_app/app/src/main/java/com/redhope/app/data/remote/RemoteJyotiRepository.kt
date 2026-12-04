package com.redhope.app.data.remote

import android.util.Base64
import com.redhope.app.data.local.LocalJyotiStore
import com.redhope.app.data.remote.dto.JyotiChatRequestDto
import com.redhope.app.data.remote.dto.JyotiChatResponseDto
import com.redhope.app.data.remote.dto.JyotiConversationDetailDto
import com.redhope.app.data.remote.dto.JyotiConversationListResponseDto
import com.redhope.app.data.remote.dto.JyotiUserContextDto
import com.redhope.app.data.remote.dto.JyotiVoiceChatResponseDto
import com.redhope.app.domain.jyoti.JyotiNlpParser
import com.redhope.app.domain.model.ExtractedBloodRequest
import com.redhope.app.domain.model.JyotiActionChip
import com.redhope.app.domain.model.JyotiConversationSummary
import com.redhope.app.domain.model.JyotiIntent
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.JyotiMessage
import com.redhope.app.domain.model.JyotiNavigationTarget
import com.redhope.app.domain.model.JyotiUserContext
import com.redhope.app.domain.model.JyotiVoiceReply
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

    private val _messages = MutableStateFlow<List<JyotiMessage>>(emptyList())
    override val messages: StateFlow<List<JyotiMessage>> = _messages.asStateFlow()

    private val _conversations = MutableStateFlow<List<JyotiConversationSummary>>(emptyList())
    override val conversations: StateFlow<List<JyotiConversationSummary>> = _conversations.asStateFlow()

    private val _activeConversationId = MutableStateFlow<String?>(null)
    override val activeConversationId: StateFlow<String?> = _activeConversationId.asStateFlow()

    override suspend fun setLanguage(language: JyotiLanguage) {
        _language.value = language
        localStore?.saveLanguage(language)
    }

    override suspend fun seedWelcomeIfEmpty(userContext: JyotiUserContext) {
        // Intentionally empty: welcome UI is rendered natively without inserting a chat bubble.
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

        val remoteResult = runCatching {
            val payload = apiClient.json.encodeToString(
                JyotiChatRequestDto(
                    conversationId = _activeConversationId.value,
                    message = trimmed,
                    language = currentLang.code,
                    city = userContext.userCity.ifBlank { null },
                    userContext = JyotiUserContextDto(
                        name = userContext.userName.ifBlank { null },
                        age = userContext.age,
                        gender = userContext.gender,
                        bloodGroup = userContext.userBloodGroup?.apiValue,
                        city = userContext.userCity.ifBlank { null },
                        district = userContext.userDistrict.ifBlank { null },
                        state = userContext.userState.ifBlank { null },
                        isDonorAvailable = userContext.isDonorAvailable,
                        daysUntilEligible = userContext.daysUntilEligible,
                        currentScreen = userContext.currentScreen
                    )
                )
            )
            val raw = apiClient.post("/api/v1/ai/chat", payload)
            val dto = apiClient.json.decodeFromString<JyotiChatResponseDto>(raw)
            if (!dto.conversationId.isNullOrBlank()) {
                _activeConversationId.value = dto.conversationId
                localStore?.saveConversationId(dto.conversationId)
            }

            val resolvedIntent = mapBackendIntent(dto.intent) ?: JyotiIntent.GENERAL_HELP
            val remoteAction = mapNavigationAction(dto.navigationTarget)
            val actions = listOfNotNull(remoteAction)

            JyotiMessage(
                id = dto.messageId?.takeIf { it.isNotBlank() } ?: UUID.randomUUID().toString(),
                isFromUser = false,
                text = dto.reply,
                timestampLabel = "Just now",
                language = currentLang,
                intent = resolvedIntent,
                actions = actions,
                isDisclaimerVisible = !dto.disclaimer.isNullOrBlank()
            )
        }

        val finalReply = remoteResult.getOrElse {
            return Result.failure(IllegalStateException("Something went wrong."))
        }

        _messages.update { it + finalReply }
        localStore?.saveMessages(_messages.value)
        return Result.success(finalReply)
    }

    override suspend fun sendVoiceMessage(
        text: String,
        userContext: JyotiUserContext
    ): Result<JyotiVoiceReply> {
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

        val remoteResult = runCatching {
            val payload = apiClient.json.encodeToString(
                JyotiChatRequestDto(
                    conversationId = _activeConversationId.value,
                    message = trimmed,
                    language = currentLang.code,
                    city = userContext.userCity.ifBlank { null },
                    userContext = JyotiUserContextDto(
                        name = userContext.userName.ifBlank { null },
                        age = userContext.age,
                        gender = userContext.gender,
                        bloodGroup = userContext.userBloodGroup?.apiValue,
                        city = userContext.userCity.ifBlank { null },
                        district = userContext.userDistrict.ifBlank { null },
                        state = userContext.userState.ifBlank { null },
                        isDonorAvailable = userContext.isDonorAvailable,
                        daysUntilEligible = userContext.daysUntilEligible,
                        currentScreen = userContext.currentScreen
                    )
                )
            )
            val streamed = apiClient.postBinary("/api/v1/ai/voice-chat/stream", payload)
            val convId = streamed.headers["x-conversation-id"]
            if (!convId.isNullOrBlank()) {
                _activeConversationId.value = convId
                localStore?.saveConversationId(convId)
            }
            val replyText = streamed.headers["x-reply-text"]
                ?.let { encoded ->
                    runCatching { String(Base64.decode(encoded, Base64.DEFAULT), Charsets.UTF_8) }.getOrNull()
                }
                .orEmpty()

            val assistantMessage = JyotiMessage(
                id = streamed.headers["x-message-id"]?.takeIf { it.isNotBlank() } ?: UUID.randomUUID().toString(),
                isFromUser = false,
                text = replyText,
                timestampLabel = "Just now",
                language = currentLang,
                intent = mapBackendIntent(streamed.headers["x-intent"]) ?: JyotiIntent.GENERAL_HELP,
                actions = listOfNotNull(mapNavigationAction(streamed.headers["x-navigation-target"])),
                isDisclaimerVisible = true
            )
            JyotiVoiceReply(
                message = assistantMessage,
                audioBytes = streamed.bytes.takeIf { it.isNotEmpty() },
                audioMimeType = streamed.contentType
            )
        }

        val voiceReply = remoteResult.getOrElse {
            return Result.failure(IllegalStateException("Something went wrong."))
        }

        _messages.update { it + voiceReply.message }
        localStore?.saveMessages(_messages.value)
        return Result.success(voiceReply)
    }

    override suspend fun clearConversation(userContext: JyotiUserContext) {
        _activeConversationId.value = null
        localStore?.clearMessages()
        _messages.value = emptyList()
    }

    override suspend fun refreshConversations(): Result<Unit> = runCatching {
        val raw = apiClient.get("/api/v1/ai/conversations?page=1&limit=25")
        val response = apiClient.json.decodeFromString<JyotiConversationListResponseDto>(raw)
        _conversations.value = response.items.map { item ->
            JyotiConversationSummary(
                id = item.id,
                title = item.title.ifBlank { "Jyoti Chat" },
                updatedAtLabel = item.updatedAt.take(10),
                messageCount = item.count?.messages ?: 0
            )
        }
    }

    override suspend fun selectConversation(conversationId: String): Result<Unit> = runCatching {
        val raw = apiClient.get("/api/v1/ai/conversations/$conversationId")
        val detail = apiClient.json.decodeFromString<JyotiConversationDetailDto>(raw)
        _activeConversationId.value = detail.id
        localStore?.saveConversationId(detail.id)
        val loadedMessages = detail.messages.map { msg ->
            val lang = msg.language?.let { JyotiLanguage.fromCode(it) } ?: _language.value
            val isUser = msg.role.equals("USER", ignoreCase = true)
            JyotiMessage(
                id = msg.id,
                isFromUser = isUser,
                text = msg.content,
                timestampLabel = msg.createdAt.take(10).ifBlank { "Earlier" },
                language = lang,
                intent = mapBackendIntent(msg.intent) ?: JyotiIntent.GENERAL_HELP,
                isDisclaimerVisible = !isUser
            )
        }
        _messages.value = loadedMessages
        localStore?.saveMessages(loadedMessages)
    }

    override suspend fun deleteConversation(conversationId: String): Result<Unit> = runCatching {
        apiClient.delete("/api/v1/ai/conversations/$conversationId")
        _conversations.update { list -> list.filterNot { it.id == conversationId } }
        if (_activeConversationId.value == conversationId) {
            _activeConversationId.value = null
            localStore?.clearMessages()
            _messages.value = emptyList()
        }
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
