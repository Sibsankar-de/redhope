package com.redhope.app.data.local

import android.content.Context

interface TokenStore {
    fun getToken(): String?
    fun saveToken(token: String?)

    fun isLoggedIn(): Boolean = !getToken().isNullOrBlank()
    fun setLoggedIn(loggedIn: Boolean) {}

    fun getCachedUserJson(): String? = null
    fun saveCachedUserJson(userJson: String?) {}
}

class SharedPreferencesTokenStore(context: Context) : TokenStore {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    override fun getToken(): String? = prefs.getString(KEY_ACCESS_TOKEN, null)

    override fun saveToken(token: String?) {
        prefs.edit().apply {
            if (token == null) {
                remove(KEY_ACCESS_TOKEN)
                putBoolean(KEY_IS_LOGGED_IN, false)
            } else {
                putString(KEY_ACCESS_TOKEN, token)
                putBoolean(KEY_IS_LOGGED_IN, true)
            }
        }.apply()
    }

    override fun isLoggedIn(): Boolean =
        prefs.getBoolean(KEY_IS_LOGGED_IN, false) && !getToken().isNullOrBlank()

    override fun setLoggedIn(loggedIn: Boolean) {
        prefs.edit().putBoolean(KEY_IS_LOGGED_IN, loggedIn).apply()
    }

    override fun getCachedUserJson(): String? = prefs.getString(KEY_CACHED_USER, null)

    override fun saveCachedUserJson(userJson: String?) {
        prefs.edit().apply {
            if (userJson == null) remove(KEY_CACHED_USER) else putString(KEY_CACHED_USER, userJson)
        }.apply()
    }

    private companion object {
        const val PREFS_NAME = "redhope_session"
        const val KEY_ACCESS_TOKEN = "access_token"
        const val KEY_IS_LOGGED_IN = "is_logged_in"
        const val KEY_CACHED_USER = "cached_user_json"
    }
}
