package com.redhope.app.data.remote

import android.util.Base64
import com.redhope.app.data.local.LocalJyotiStore
import com.redhope.app.data.remote.dto.JyotiChatRequestDto
import com.redhope.app.data.remote.dto.JyotiConversationDetailDto
import com.redhope.app.data.remote.dto.JyotiConversationListResponseDto
import com.redhope.app.data.remote.dto.JyotiStreamActionDto
import com.redhope.app.data.remote.dto.JyotiStreamDeltaDto
import com.redhope.app.data.remote.dto.JyotiStreamDoneDto
import com.redhope.app.data.remote.dto.JyotiStreamErrorDto
import com.redhope.app.data.remote.dto.JyotiStreamRoomDto
import com.redhope.app.data.remote.dto.JyotiUserContextDto
import com.redhope.app.data.remote.dto.JyotiVoiceChatResponseDto
import com.redhope.app.domain.jyoti.JyotiNlpParser
import com.redhope.app.domain.model.ExtractedBloodRequest
import com.redhope.app.domain.model.JyotiActionChip
import com.redhope.app.domain.model.JyotiActionStatus
import com.redhope.app.domain.model.JyotiAgentAction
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
import kotlin.time.TimeMark
import kotlin.time.TimeSource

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
        var replyId = "streaming-${UUID.randomUUID()}"
        val pendingReply = JyotiMessage(
            id = replyId,
            isFromUser = false,
            text = "",
            timestampLabel = "Just now",
            language = currentLang,
            isStreaming = true
        )
        _messages.update { it + userMessage + pendingReply }

        fun updateReply(transform: (JyotiMessage) -> JyotiMessage) {
            _messages.update { items -> items.map { if (it.id == replyId) transform(it) else it } }
        }

        val streamed = runCatching {
            var completed = false
            var actionsStarted: TimeMark? = null
            val payload = buildChatPayload(trimmed, currentLang, userContext)
            apiClient.eventStream("/api/v1/ai/chat/stream", payload).collect { event ->
                when (event.event) {
                    "room" -> rememberConversation(
                        apiClient.json.decodeFromString<JyotiStreamRoomDto>(event.data).conversationId
                    )
                    "action" -> {
                        val dto = apiClient.json.decodeFromString<JyotiStreamActionDto>(event.data)
                        val action = JyotiAgentAction(dto.id, dto.label, JyotiActionStatus.fromApiValue(dto.status))
                        val startedAt = actionsStarted ?: TimeSource.Monotonic.markNow().also { actionsStarted = it }
                        updateReply { reply ->
                            val known = reply.agentActions.any { it.id == action.id }
                            val actions = if (known) {
                                reply.agentActions.map { if (it.id == action.id) action else it }
                            } else {
                                reply.agentActions + action
                            }
                            reply.copy(
                                agentActions = actions,
                                actionsDurationMillis = startedAt.elapsedNow().inWholeMilliseconds
                                    .takeIf { actions.none { it.status == JyotiActionStatus.RUNNING } }
                            )
                        }
                    }
                    "delta" -> {
                        val delta = apiClient.json.decodeFromString<JyotiStreamDeltaDto>(event.data).text
                        updateReply { it.copy(text = it.text + delta) }
                    }
                    "done" -> {
                        val done = apiClient.json.decodeFromString<JyotiStreamDoneDto>(event.data)
                        rememberConversation(done.conversationId)
                        updateReply {
                            it.copy(
                                id = done.messageId,
                                isStreaming = false,
                                intent = mapBackendIntent(done.intent) ?: JyotiIntent.GENERAL_HELP,
                                actions = listOfNotNull(mapNavigationAction(done.navigationTarget)),
                                isDisclaimerVisible = !done.disclaimer.isNullOrBlank()
                            )
                        }
                        replyId = done.messageId
                        completed = true
                    }
                    "error" -> throw IOException(
                        apiClient.json.decodeFromString<JyotiStreamErrorDto>(event.data).message
                    )
                }
            }
            check(completed) { "The reply ended before it was complete." }
            _messages.value.first { it.id == replyId }
        }

        return streamed.fold(
            onSuccess = { reply ->
                localStore?.saveMessages(_messages.value)
                Result.success(reply)
            },
            onFailure = {
                _messages.update { items -> items.filterNot { it.id == replyId } }
                Result.failure(IllegalStateException("Something went wrong."))
            }
        )
    }

    private fun rememberConversation(conversationId: String) {
        if (conversationId.isBlank()) return
        _activeConversationId.value = conversationId
        localStore?.saveConversationId(conversationId)
    }

    private fun buildChatPayload(
        message: String,
        language: JyotiLanguage,
        userContext: JyotiUserContext
    ): String = apiClient.json.encodeToString(
        JyotiChatRequestDto(
            conversationId = _activeConversationId.value,
            message = message,
            language = language.code,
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
            val payload = buildChatPayload(trimmed, currentLang, userContext)
            val streamed = apiClient.postBinary("/api/v1/ai/voice-chat/stream", payload)
            streamed.headers["x-conversation-id"]?.let(::rememberConversation)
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
