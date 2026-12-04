package com.redhope.app.data.remote.dto

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class JyotiUserContextDto(
    val name: String? = null,
    val age: Int? = null,
    val gender: String? = null,
    val bloodGroup: String? = null,
    val city: String? = null,
    val district: String? = null,
    val state: String? = null,
    val isDonorAvailable: Boolean? = null,
    val daysUntilEligible: Int? = null,
    val currentScreen: String? = null
)

@Serializable
data class JyotiChatRequestDto(
    val conversationId: String? = null,
    val message: String,
    val language: String = "en",
    val city: String? = null,
    val latitude: Double? = null,
    val longitude: Double? = null,
    val userContext: JyotiUserContextDto? = null
)

@Serializable
data class JyotiStreamRoomDto(
    val conversationId: String
)

@Serializable
data class JyotiStreamActionDto(
    val id: String,
    val label: String,
    val status: String
)

@Serializable
data class JyotiStreamDeltaDto(
    val text: String
)

@Serializable
data class JyotiStreamDoneDto(
    val conversationId: String,
    val messageId: String,
    val intent: String? = null,
    val navigationTarget: String? = null,
    val suggestions: List<String> = emptyList(),
    val awaitingConfirmation: Boolean = false,
    val disclaimer: String? = null
)

@Serializable
data class JyotiStreamErrorDto(
    val message: String = "Something went wrong."
)

@Serializable
data class JyotiVoiceChatResponseDto(
    val conversationId: String? = null,
    val messageId: String? = null,
    val reply: String,
    val intent: String? = null,
    val language: String? = null,
    val navigationTarget: String? = null,
    val suggestions: List<String> = emptyList(),
    val disclaimer: String? = null,
    val audioBase64: String? = null,
    val audioMimeType: String? = null
)

@Serializable
data class JyotiConversationCountDto(
    val messages: Int = 0
)

@Serializable
data class JyotiConversationSummaryDto(
    val id: String,
    val title: String = "Jyoti Chat",
    val updatedAt: String = "",
    @SerialName("_count")
    val count: JyotiConversationCountDto? = null
)

@Serializable
data class JyotiConversationListResponseDto(
    val items: List<JyotiConversationSummaryDto> = emptyList()
)

@Serializable
data class JyotiConversationMessageDto(
    val id: String,
    val role: String,
    val content: String,
    val intent: String? = null,
    val language: String? = null,
    val createdAt: String = ""
)

@Serializable
data class JyotiConversationDetailDto(
    val id: String,
    val title: String = "Jyoti Chat",
    val messages: List<JyotiConversationMessageDto> = emptyList()
)
