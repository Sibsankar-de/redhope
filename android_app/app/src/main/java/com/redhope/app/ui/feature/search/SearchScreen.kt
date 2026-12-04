package com.redhope.app.ui.feature.search

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.LocationOn
import androidx.compose.material.icons.outlined.MyLocation
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.redhope.app.data.location.DeviceLocationProvider
import com.redhope.app.domain.model.AvailabilityLevel
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.DataFreshnessLevel
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.model.VerificationTier
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.BloodGroupSelector
import com.redhope.app.ui.components.JyotiAiLogo
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeEmptyState
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSectionHeader
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.LocalAppStrings
import com.redhope.app.ui.theme.RedHopeSpacing
import kotlinx.coroutines.launch

@Composable
fun SearchScreen(
    state: SearchUiState,
    onBloodGroupSelected: (BloodGroup?) -> Unit,
    onLocationQueryChange: (String) -> Unit,
    onClearFilters: () -> Unit,
    onBack: () -> Unit = {},
    onOrganizationClick: (String) -> Unit,
    onNaturalLanguageQueryChange: (String) -> Unit = {},
    onApplyNaturalLanguageSearch: () -> Unit = {},
    onOpenEcosystemPartners: () -> Unit = {},
    onLocationDetecting: (Boolean) -> Unit = {},
    onUseLiveLocation: (Double, Double, String?) -> Unit = { _, _, _ -> },
    onClearLiveLocation: () -> Unit = {},
    onLocationError: (String) -> Unit = {},
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    val detectLocation: () -> Unit = {
        onLocationDetecting(true)
        scope.launch {
            DeviceLocationProvider.fetchCurrentLocation(context).fold(
                onSuccess = { resolved ->
                    onUseLiveLocation(resolved.latitude, resolved.longitude, resolved.city)
                },
                onFailure = { err ->
                    onLocationError(err.message ?: "Unable to detect live location.")
                }
            )
        }
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        val granted = grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        if (granted) {
            detectLocation()
        } else {
            onLocationError("Location permission denied. Enter a city to search.")
        }
    }

    LaunchedEffect(Unit) {
        if (DeviceLocationProvider.hasLocationPermission(context) &&
            !state.isUsingLiveLocation &&
            state.locationQuery.isBlank()
        ) {
            detectLocation()
        }
    }
    LazyColumn(
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = LocalAppStrings.current.titleFindBlood,
                trailingAction = {
                    RedHopeTextButton(text = "Partners", onClick = onOpenEcosystemPartners)
                }
            )
        }

        if (state.errorMessage != null) {
            item {
                RedHopeErrorBanner(message = state.errorMessage)
            }
        }

        item {
            RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                Column(verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)
                    ) {
                        JyotiAiLogo(size = 20.dp)
                        Text(
                            text = "Natural-Language Search",
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                    }
                    RedHopeTextField(
                        value = state.naturalLanguageQuery,
                        onValueChange = onNaturalLanguageQueryChange,
                        label = "Describe what you need",
                        placeholder = "e.g. Need O- blood in Bengaluru"
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        state.naturalLanguageInterpretation?.let { summary ->
                            RedHopeStatusBadge(
                                text = summary,
                                tone = BadgeTone.INFO,
                                modifier = Modifier.weight(1f, fill = false)
                            )
                        } ?: Spacer(modifier = Modifier.weight(1f))
                        RedHopeOutlinedButton(
                            text = "Smart Search",
                            onClick = onApplyNaturalLanguageSearch,
                            enabled = state.naturalLanguageQuery.isNotBlank()
                        )
                    }
                }
            }
        }

        item {
            RedHopeTextField(
                value = state.locationQuery,
                onValueChange = onLocationQueryChange,
                label = "City, area, or organization",
                placeholder = "e.g. Bengaluru",
                leadingIcon = {
                    Icon(
                        imageVector = Icons.Outlined.Search,
                        contentDescription = null
                    )
                },
                trailingIcon = {
                    IconButton(
                        onClick = {
                            if (state.isDetectingLocation) return@IconButton
                            if (state.isUsingLiveLocation) {
                                onClearLiveLocation()
                            } else if (DeviceLocationProvider.hasLocationPermission(context)) {
                                detectLocation()
                            } else {
                                permissionLauncher.launch(
                                    arrayOf(
                                        Manifest.permission.ACCESS_FINE_LOCATION,
                                        Manifest.permission.ACCESS_COARSE_LOCATION
                                    )
                                )
                            }
                        },
                        enabled = !state.isDetectingLocation
                    ) {
                        if (state.isDetectingLocation) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(18.dp),
                                strokeWidth = 2.dp
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Outlined.MyLocation,
                                contentDescription = if (state.isUsingLiveLocation) {
                                    "Live location active, tap to clear"
                                } else {
                                    "Use live location"
                                },
                                tint = if (state.isUsingLiveLocation) {
                                    MaterialTheme.colorScheme.primary
                                } else {
                                    MaterialTheme.colorScheme.onSurfaceVariant
                                }
                            )
                        }
                    }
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
                title = "Verified Organizations (${state.organizations.size})"
            )
        }

        if (state.organizations.isEmpty() && !state.isLoading) {
            item {
                RedHopeEmptyState(
                    title = "No matching organizations",
                    message = "Try clearing filters or searching another city.",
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
                    horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    RedHopeStatusBadge(
                        text = organization.type.displayName,
                        tone = BadgeTone.NEUTRAL
                    )
                    if (organization.isVerified) {
                        val tierTone = when (organization.verificationTier) {
                            VerificationTier.GOVT_AUTHORISED -> BadgeTone.SUCCESS
                            else -> BadgeTone.INFO
                        }
                        RedHopeStatusBadge(
                            text = organization.verificationTier.displayName,
                            tone = tierTone
                        )
                    }
                    val freshnessTone = when (organization.freshnessLevel) {
                        DataFreshnessLevel.LIVE -> BadgeTone.SUCCESS
                        DataFreshnessLevel.RECENT -> BadgeTone.INFO
                        DataFreshnessLevel.STALE -> BadgeTone.WARNING
                    }
                    RedHopeStatusBadge(
                        text = organization.freshnessLevel.displayName,
                        tone = freshnessTone
                    )
                }
            }

            if (organization.distanceKm != null) {
                Text(
                    text = "${organization.distanceKm} km",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary
                )
            } else if (organization.city.isNotBlank()) {
                Text(
                    text = organization.city,
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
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
                text = listOf(organization.address, organization.city, organization.state)
                    .filter { it.isNotBlank() }
                    .joinToString(", "),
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
                RedHopeStatusBadge(
                    text = "${selectedAvailability.bloodGroup.label}: ${selectedAvailability.unitsAvailable} units",
                    tone = selectedAvailability.level.toBadgeTone()
                )
            } else {
                Text(
                    text = "Tap to view blood availability",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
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
    AvailabilityLevel.CRITICAL -> BadgeTone.PRIMARY
    AvailabilityLevel.OUT_OF_STOCK -> BadgeTone.NEUTRAL
}
