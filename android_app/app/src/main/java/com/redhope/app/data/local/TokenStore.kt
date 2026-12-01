package com.redhope.app.data.local

import android.content.Context

interface TokenStore {
    fun getToken(): String?
    fun saveToken(token: String?)
}

class SharedPreferencesTokenStore(context: Context) : TokenStore {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    override fun getToken(): String? = prefs.getString(KEY_ACCESS_TOKEN, null)

    override fun saveToken(token: String?) {
        prefs.edit().apply {
            if (token == null) remove(KEY_ACCESS_TOKEN) else putString(KEY_ACCESS_TOKEN, token)
        }.apply()
    }

    private companion object {
        const val PREFS_NAME = "redhope_session"
        const val KEY_ACCESS_TOKEN = "access_token"
    }
}
