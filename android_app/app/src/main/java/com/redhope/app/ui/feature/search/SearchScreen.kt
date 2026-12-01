package com.redhope.app.ui.feature.search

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
import androidx.compose.material.icons.outlined.LocationOn
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.redhope.app.domain.model.AvailabilityLevel
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.Organization
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.BloodGroupSelector
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeEmptyState
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSectionHeader
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.RedHopeSpacing

@Composable
fun SearchScreen(
    state: SearchUiState,
    onBloodGroupSelected: (BloodGroup?) -> Unit,
    onLocationQueryChange: (String) -> Unit,
    onClearFilters: () -> Unit,
    onOrganizationClick: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = "Find Blood",
                subtitle = "Search verified blood banks & hospitals nearby"
            )
        }

        item {
            RedHopeTextField(
                value = state.locationQuery,
                onValueChange = onLocationQueryChange,
                label = "City, area, or organization",
                placeholder = "e.g. Bengaluru, Residency Road",
                leadingIcon = {
                    Icon(
                        imageVector = Icons.Outlined.Search,
                        contentDescription = null
                    )
                }
            )
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)) {
                RedHopeSectionHeader(title = "Blood Group")
                BloodGroupSelector(
                    selectedBloodGroup = state.selectedBloodGroup,
                    onSelect = onBloodGroupSelected,
                    includeAllOption = true
                )
            }
        }

        item {
            RedHopeSectionHeader(
                title = "Nearby Organizations (${state.organizations.size})"
            )
        }

        if (state.organizations.isEmpty() && !state.isLoading) {
            item {
                RedHopeEmptyState(
                    title = "No matching organizations",
                    message = "Try clearing the blood group filter or searching a broader city.",
                    actionLabel = "Clear Filters",
                    onActionClick = onClearFilters
                )
            }
        } else {
            items(
                items = state.organizations,
                key = { it.id }
            ) { org ->
                OrganizationSummaryCard(
                    organization = org,
                    selectedBloodGroup = state.selectedBloodGroup,
                    onClick = { onOrganizationClick(org.id) }
                )
            }
        }
    }
}

@Composable
private fun OrganizationSummaryCard(
    organization: Organization,
    selectedBloodGroup: BloodGroup?,
    onClick: () -> Unit
) {
    val selectedAvailability = selectedBloodGroup?.let { organization.availabilityFor(it) }

    RedHopeCard(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = organization.name,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    RedHopeStatusBadge(
                        text = organization.type.displayName,
                        tone = BadgeTone.NEUTRAL
                    )
                    if (organization.isVerified) {
                        RedHopeStatusBadge(
                            text = "Verified",
                            tone = BadgeTone.INFO
                        )
                    }
                }
            }

            Text(
                text = "${organization.distanceKm} km",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.primary
            )
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
        ) {
            Icon(
                imageVector = Icons.Outlined.LocationOn,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text(
                text = "${organization.address}, ${organization.city}",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.md))
        RedHopeDivider()
        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (selectedAvailability != null) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    RedHopeStatusBadge(
                        text = "${selectedAvailability.bloodGroup.label}: ${selectedAvailability.unitsAvailable} units",
                        tone = selectedAvailability.level.toBadgeTone()
                    )
                }
            } else {
                Text(
                    text = "${organization.availableGroupsCount()} of 8 blood groups in stock",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurface
                )
            }

            Text(
                text = organization.updatedAtLabel,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

internal fun AvailabilityLevel.toBadgeTone(): BadgeTone = when (this) {
    AvailabilityLevel.AVAILABLE -> BadgeTone.SUCCESS
    AvailabilityLevel.LOW -> BadgeTone.WARNING
    AvailabilityLevel.OUT_OF_STOCK -> BadgeTone.NEUTRAL
}
