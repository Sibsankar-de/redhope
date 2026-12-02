package com.redhope.app.data.remote.dto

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
