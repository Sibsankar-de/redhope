package com.redhope.app.ui.feature.search

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import com.redhope.app.domain.model.BloodAvailability
import com.redhope.app.domain.model.DataFreshnessLevel
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.model.VerificationTier
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeSectionHeader
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.theme.RedHopeSpacing

@Composable
fun OrganizationDetailScreen(
    organization: Organization,
    onBack: () -> Unit,
    onRequestBloodClick: (Organization) -> Unit,
    onGiveFeedbackClick: (Organization) -> Unit = {},
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current

    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onBack) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                        contentDescription = "Back"
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = organization.name,
                        style = MaterialTheme.typography.titleLarge,
                        color = MaterialTheme.colorScheme.onBackground
                    )
                    Text(
                        text = if (organization.distanceKm != null) {
                            "${organization.type.displayName} • ${organization.distanceKm} km away"
                        } else {
                            "${organization.type.displayName} • ${organization.city}"
                        },
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
            Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
            RedHopeDivider()
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (organization.isVerified) {
                        val tierTone = when (organization.verificationTier) {
                            VerificationTier.GOVT_AUTHORISED -> BadgeTone.SUCCESS
                            else -> BadgeTone.INFO
                        }
                        RedHopeStatusBadge(text = organization.verificationTier.displayName, tone = tierTone)
                    }
                    val freshnessTone = when (organization.freshnessLevel) {
                        DataFreshnessLevel.LIVE -> BadgeTone.SUCCESS
                        DataFreshnessLevel.RECENT -> BadgeTone.INFO
                        DataFreshnessLevel.STALE -> BadgeTone.WARNING
                    }
                    RedHopeStatusBadge(
                        text = "${organization.freshnessLevel.displayName} • ${organization.updatedAtLabel}",
                        tone = freshnessTone
                    )
                }

                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                InfoRow(label = "Address", value = "${organization.address}, ${organization.city}")
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                InfoRow(label = "Hours", value = organization.operatingHours)
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                InfoRow(label = "Phone", value = organization.phone)
                Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                InfoRow(label = "Email", value = organization.email)

                Spacer(modifier = Modifier.height(RedHopeSpacing.md))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
                ) {
                    RedHopeOutlinedButton(
                        text = "Call",
                        onClick = {
                            val dialIntent = Intent(Intent.ACTION_DIAL).apply {
                                data = Uri.parse("tel:${organization.phone}")
                            }
                            context.startActivity(dialIntent)
                        },
                        modifier = Modifier.weight(1f)
                    )
                    RedHopeOutlinedButton(
                        text = "Directions",
                        onClick = {
                            val query = Uri.encode("${organization.name}, ${organization.address}, ${organization.city}")
                            val mapIntent = Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=$query"))
                            context.startActivity(mapIntent)
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)) {
                RedHopePrimaryButton(
                    text = "Create Emergency Blood Request",
                    onClick = { onRequestBloodClick(organization) },
                    modifier = Modifier.fillMaxWidth()
                )
                RedHopeOutlinedButton(
                    text = "Give Community Feedback",
                    onClick = { onGiveFeedbackClick(organization) },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            RedHopeSectionHeader(title = "Blood Availability")
        }

        items(
            items = organization.inventory,
            key = { it.bloodGroup.name }
        ) { item ->
            BloodAvailabilityRow(availability = item)
        }
    }
}

@Composable
private fun InfoRow(
    label: String,
    value: String
) {
    Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
        Text(
            text = label.uppercase(),
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Text(
            text = value,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurface
        )
    }
}

@Composable
private fun BloodAvailabilityRow(availability: BloodAvailability) {
    RedHopeCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    text = availability.bloodGroup.label,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Text(
                    text = "${availability.unitsAvailable} units available",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            RedHopeStatusBadge(
                text = availability.level.displayName,
                tone = availability.level.toBadgeTone()
            )
        }
    }
}
