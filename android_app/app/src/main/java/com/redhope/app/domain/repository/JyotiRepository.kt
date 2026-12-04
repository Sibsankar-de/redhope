package com.redhope.app.domain.repository

import com.redhope.app.domain.model.ExtractedBloodRequest
import com.redhope.app.domain.model.JyotiConversationSummary
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.JyotiMessage
import com.redhope.app.domain.model.JyotiUserContext
import com.redhope.app.domain.model.JyotiVoiceReply
import com.redhope.app.domain.model.NaturalLanguageSearchQuery
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

interface JyotiRepository {
    val messages: StateFlow<List<JyotiMessage>>
    val language: StateFlow<JyotiLanguage>
    val conversations: StateFlow<List<JyotiConversationSummary>>
        get() = MutableStateFlow(emptyList())
    val activeConversationId: StateFlow<String?>
        get() = MutableStateFlow(null)

    suspend fun setLanguage(language: JyotiLanguage)
    suspend fun seedWelcomeIfEmpty(userContext: JyotiUserContext)
    suspend fun sendMessage(text: String, userContext: JyotiUserContext): Result<JyotiMessage>
    suspend fun sendVoiceMessage(text: String, userContext: JyotiUserContext): Result<JyotiVoiceReply> =
        sendMessage(text, userContext).map { JyotiVoiceReply(message = it) }
    suspend fun clearConversation(userContext: JyotiUserContext)
    suspend fun refreshConversations(): Result<Unit> = Result.success(Unit)
    suspend fun selectConversation(conversationId: String): Result<Unit> = Result.success(Unit)
    suspend fun deleteConversation(conversationId: String): Result<Unit> = Result.success(Unit)
    fun parseNaturalLanguageSearch(query: String): NaturalLanguageSearchQuery
    fun extractRequestDetails(
        text: String,
        fallbackCity: String = "",
        fallbackPhone: String = ""
    ): ExtractedBloodRequest
}
