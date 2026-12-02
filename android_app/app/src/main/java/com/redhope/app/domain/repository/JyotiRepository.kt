package com.redhope.app.domain.repository

import com.redhope.app.domain.model.ExtractedBloodRequest
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.JyotiMessage
import com.redhope.app.domain.model.JyotiUserContext
import com.redhope.app.domain.model.NaturalLanguageSearchQuery
import kotlinx.coroutines.flow.StateFlow

interface JyotiRepository {
    val messages: StateFlow<List<JyotiMessage>>
    val language: StateFlow<JyotiLanguage>

    suspend fun setLanguage(language: JyotiLanguage)
    suspend fun seedWelcomeIfEmpty(userContext: JyotiUserContext)
    suspend fun sendMessage(text: String, userContext: JyotiUserContext): Result<JyotiMessage>
    suspend fun clearConversation(userContext: JyotiUserContext)
    fun parseNaturalLanguageSearch(query: String): NaturalLanguageSearchQuery
    fun extractRequestDetails(
        text: String,
        fallbackCity: String = "",
        fallbackPhone: String = ""
    ): ExtractedBloodRequest
}
