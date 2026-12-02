package com.redhope.app.data.local

import android.content.Context
import android.content.SharedPreferences
import com.redhope.app.domain.model.JyotiIntent
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.JyotiMessage
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class LocalJyotiStore(context: Context) {

    private val prefs: SharedPreferences =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private val json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
    }

    fun loadLanguage(): JyotiLanguage {
        val code = prefs.getString(KEY_LANGUAGE, JyotiLanguage.ENGLISH.code).orEmpty()
        return JyotiLanguage.fromCode(code)
    }

    fun saveLanguage(language: JyotiLanguage) {
        prefs.edit().putString(KEY_LANGUAGE, language.code).apply()
    }

    fun loadMessages(): List<JyotiMessage> {
        val raw = prefs.getString(KEY_MESSAGES, null)
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            json.decodeFromString<List<StoredJyotiMessage>>(raw).map { it.toDomain() }
        }.getOrElse { emptyList() }
    }

    fun saveMessages(messages: List<JyotiMessage>) {
        val trimmed = messages.takeLast(MAX_STORED_MESSAGES).map { it.toStored() }
        prefs.edit().putString(KEY_MESSAGES, json.encodeToString(trimmed)).apply()
    }

    fun clearMessages() {
        prefs.edit().remove(KEY_MESSAGES).remove(KEY_CONVERSATION_ID).apply()
    }

    fun loadConversationId(): String? =
        prefs.getString(KEY_CONVERSATION_ID, null)?.takeIf { it.isNotBlank() }

    fun saveConversationId(conversationId: String?) {
        val editor = prefs.edit()
        if (conversationId.isNullOrBlank()) {
            editor.remove(KEY_CONVERSATION_ID)
        } else {
            editor.putString(KEY_CONVERSATION_ID, conversationId)
        }
        editor.apply()
    }

    @Serializable
    private data class StoredJyotiMessage(
        val id: String,
        val isFromUser: Boolean,
        val text: String,
        val timestampLabel: String,
        val languageCode: String = JyotiLanguage.ENGLISH.code,
        val intentName: String? = null,
        val isDisclaimerVisible: Boolean = false
    ) {
        fun toDomain(): JyotiMessage = JyotiMessage(
            id = id,
            isFromUser = isFromUser,
            text = text,
            timestampLabel = timestampLabel,
            language = JyotiLanguage.fromCode(languageCode),
            intent = intentName?.let { name ->
                JyotiIntent.entries.firstOrNull { it.name == name }
            },
            isDisclaimerVisible = isDisclaimerVisible
        )
    }

    private fun JyotiMessage.toStored(): StoredJyotiMessage = StoredJyotiMessage(
        id = id,
        isFromUser = isFromUser,
        text = text,
        timestampLabel = timestampLabel,
        languageCode = language.code,
        intentName = intent?.name,
        isDisclaimerVisible = isDisclaimerVisible
    )

    private companion object {
        const val PREFS_NAME = "redhope_jyoti_store"
        const val KEY_LANGUAGE = "jyoti_language"
        const val KEY_MESSAGES = "jyoti_messages"
        const val KEY_CONVERSATION_ID = "jyoti_conversation_id"
        const val MAX_STORED_MESSAGES = 40
    }
}
