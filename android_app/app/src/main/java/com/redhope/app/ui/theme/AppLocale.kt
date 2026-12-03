package com.redhope.app.ui.theme

import android.app.LocaleManager
import android.content.Context
import android.os.Build
import android.os.LocaleList
import com.redhope.app.domain.model.JyotiLanguage
import java.util.Locale

fun applyAppLocale(context: Context, language: JyotiLanguage) {
    val locale = Locale.forLanguageTag(language.code)
    Locale.setDefault(locale)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        val localeManager = context.getSystemService(LocaleManager::class.java)
        localeManager?.applicationLocales = LocaleList.forLanguageTags(language.code)
    }
}
