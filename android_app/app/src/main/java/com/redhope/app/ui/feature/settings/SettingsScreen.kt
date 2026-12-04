package com.redhope.app.ui.feature.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Translate
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuAnchorType
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.redhope.app.domain.model.EcosystemPreferences
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.ThemeMode
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.theme.LocalAppStrings
import com.redhope.app.ui.theme.RedHopeSpacing

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(
    preferences: EcosystemPreferences,
    onThemeModeSelected: (ThemeMode) -> Unit,
    onLanguageSelected: (JyotiLanguage) -> Unit,
    onDefaultJyotiLanguageSelected: (JyotiLanguage?) -> Unit = {},
    onRuralModeToggle: (Boolean) -> Unit,
    onHighContrastToggle: (Boolean) -> Unit,
    onOpenNotificationPreferences: () -> Unit,
    onBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val strings = LocalAppStrings.current
    val selectedThemeLabel = when (preferences.themeMode) {
        ThemeMode.SYSTEM -> strings.themeSystem
        ThemeMode.LIGHT -> strings.themeLight
        ThemeMode.DARK -> strings.themeDark
    }

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = strings.titleSettings,
                onBack = onBack
            )
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = strings.appearance,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    RedHopeStatusBadge(
                        text = selectedThemeLabel,
                        tone = BadgeTone.PRIMARY
                    )
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                Text(
                    text = strings.appearanceNote,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                FlowRow(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                    verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                ) {
                    listOf(
                        ThemeMode.DARK to strings.themeDark,
                        ThemeMode.LIGHT to strings.themeLight,
                        ThemeMode.SYSTEM to strings.themeSystem
                    ).forEach { (mode, label) ->
                        RedHopeSelectableChip(
                            label = label,
                            selected = preferences.themeMode == mode,
                            onClick = { onThemeModeSelected(mode) }
                        )
                    }
                }
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = strings.appLanguage,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    RedHopeStatusBadge(
                        text = preferences.preferredLanguage.nativeName,
                        tone = BadgeTone.PRIMARY
                    )
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                Text(
                    text = strings.appLanguageNote,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                LanguageSelectorDropdown(
                    label = strings.appLanguage,
                    selectedLanguage = preferences.preferredLanguage,
                    sameAsAppLabel = null,
                    onSelect = { lang -> if (lang != null) onLanguageSelected(lang) }
                )
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = strings.defaultJyotiLanguage,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    RedHopeStatusBadge(
                        text = preferences.effectiveJyotiLanguage.nativeName,
                        tone = BadgeTone.PRIMARY
                    )
                }
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                Text(
                    text = strings.defaultJyotiLanguageNote,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                LanguageSelectorDropdown(
                    label = strings.defaultJyotiLanguage,
                    selectedLanguage = preferences.defaultJyotiLanguage,
                    sameAsAppLabel = "Same as App (${preferences.preferredLanguage.nativeName})",
                    onSelect = onDefaultJyotiLanguageSelected
                )
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = strings.accessibilityAndData,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = strings.ruralBandwidthMode,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = strings.ruralBandwidthSub,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(
                        checked = preferences.ruralLowBandwidthMode,
                        onCheckedChange = onRuralModeToggle
                    )
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.md))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = strings.highContrastMode,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Text(
                            text = strings.highContrastSub,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(
                        checked = preferences.highContrastAccessibility,
                        onCheckedChange = onHighContrastToggle
                    )
                }
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Text(
                    text = strings.titleAlerts,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                Text(
                    text = "Manage emergency request alerts, camp reminders, and updates.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                RedHopeOutlinedButton(
                    text = strings.notificationPreferences,
                    onClick = onOpenNotificationPreferences,
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun LanguageSelectorDropdown(
    label: String,
    selectedLanguage: JyotiLanguage?,
    sameAsAppLabel: String?,
    onSelect: (JyotiLanguage?) -> Unit
) {
    var expanded by remember { mutableStateOf(false) }

    fun formatLang(lang: JyotiLanguage): String =
        if (lang == JyotiLanguage.ENGLISH) lang.nativeName else "${lang.nativeName} (${lang.displayName})"

    val displayValue = when {
        selectedLanguage != null -> formatLang(selectedLanguage)
        sameAsAppLabel != null -> sameAsAppLabel
        else -> ""
    }

    ExposedDropdownMenuBox(
        expanded = expanded,
        onExpandedChange = { expanded = !expanded },
        modifier = Modifier.fillMaxWidth()
    ) {
        OutlinedTextField(
            value = displayValue,
            onValueChange = {},
            readOnly = true,
            singleLine = true,
            label = { Text(text = label, style = MaterialTheme.typography.bodyMedium) },
            leadingIcon = {
                Icon(
                    imageVector = Icons.Outlined.Translate,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary
                )
            },
            trailingIcon = {
                ExposedDropdownMenuDefaults.TrailingIcon(expanded = expanded)
            },
            shape = MaterialTheme.shapes.small,
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = MaterialTheme.colorScheme.primary,
                unfocusedBorderColor = MaterialTheme.colorScheme.outlineVariant,
                focusedContainerColor = MaterialTheme.colorScheme.surface,
                unfocusedContainerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f)
            ),
            modifier = Modifier
                .fillMaxWidth()
                .menuAnchor(ExposedDropdownMenuAnchorType.PrimaryNotEditable)
        )

        ExposedDropdownMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false }
        ) {
            if (sameAsAppLabel != null) {
                val isSelected = selectedLanguage == null
                DropdownMenuItem(
                    text = {
                        Text(
                            text = sameAsAppLabel,
                            style = MaterialTheme.typography.bodyMedium,
                            color = if (isSelected) {
                                MaterialTheme.colorScheme.primary
                            } else {
                                MaterialTheme.colorScheme.onSurface
                            }
                        )
                    },
                    trailingIcon = if (isSelected) {
                        {
                            Icon(
                                imageVector = Icons.Outlined.Check,
                                contentDescription = "Selected",
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    } else {
                        null
                    },
                    onClick = {
                        onSelect(null)
                        expanded = false
                    }
                )
            }

            JyotiLanguage.entries.forEach { lang ->
                val isSelected = selectedLanguage == lang
                DropdownMenuItem(
                    text = {
                        Text(
                            text = formatLang(lang),
                            style = MaterialTheme.typography.bodyMedium,
                            color = if (isSelected) {
                                MaterialTheme.colorScheme.primary
                            } else {
                                MaterialTheme.colorScheme.onSurface
                            }
                        )
                    },
                    trailingIcon = if (isSelected) {
                        {
                            Icon(
                                imageVector = Icons.Outlined.Check,
                                contentDescription = "Selected",
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    } else {
                        null
                    },
                    onClick = {
                        onSelect(lang)
                        expanded = false
                    }
                )
            }
        }
    }
}
