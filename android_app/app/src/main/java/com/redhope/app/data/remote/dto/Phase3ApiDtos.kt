package com.redhope.app.data.remote.dto

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class JyotiChatRequestDto(
    val conversationId: String? = null,
    val message: String,
    val language: String = "en",
    val city: String? = null,
    val latitude: Double? = null,
    val longitude: Double? = null
)

@Serializable
data class JyotiChatResponseDto(
    val conversationId: String? = null,
    val messageId: String? = null,
    val reply: String,
    val intent: String? = null,
    val language: String? = null,
    val navigationTarget: String? = null,
    val suggestions: List<String> = emptyList(),
    val disclaimer: String? = null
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
