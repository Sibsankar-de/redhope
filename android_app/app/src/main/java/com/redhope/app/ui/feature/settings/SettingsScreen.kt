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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.redhope.app.domain.model.EcosystemPreferences
import com.redhope.app.domain.model.JyotiLanguage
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
    onLanguageSelected: (JyotiLanguage) -> Unit,
    onRuralModeToggle: (Boolean) -> Unit,
    onHighContrastToggle: (Boolean) -> Unit,
    onOpenNotificationPreferences: () -> Unit,
    onBack: () -> Unit,
    modifier: Modifier = Modifier
) {
    val strings = LocalAppStrings.current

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

                FlowRow(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                    verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                ) {
                    JyotiLanguage.entries.forEach { lang ->
                        RedHopeSelectableChip(
                            label = if (lang == JyotiLanguage.ENGLISH) {
                                lang.nativeName
                            } else {
                                "${lang.nativeName} (${lang.displayName})"
                            },
                            selected = preferences.preferredLanguage == lang,
                            onClick = { onLanguageSelected(lang) }
                        )
                    }
                }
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
