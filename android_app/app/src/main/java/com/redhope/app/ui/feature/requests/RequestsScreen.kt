package com.redhope.app.ui.feature.requests

import android.content.Context
import android.content.Intent
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.domain.model.ShareableRequestFormatter
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.BloodGroupSelector
import com.redhope.app.ui.components.RedHopeCard
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.components.RedHopeEmptyState
import com.redhope.app.ui.components.RedHopeErrorBanner
import com.redhope.app.ui.components.RedHopeOutlinedButton
import com.redhope.app.ui.components.RedHopePrimaryButton
import com.redhope.app.ui.components.RedHopeProgressBar
import com.redhope.app.ui.components.RedHopeScreenHeader
import com.redhope.app.ui.components.RedHopeSelectableChip
import com.redhope.app.ui.components.RedHopeStatusBadge
import com.redhope.app.ui.components.RedHopeTextButton
import com.redhope.app.ui.components.RedHopeTextField
import com.redhope.app.ui.theme.LocalAppStrings
import com.redhope.app.ui.theme.RedHopeSpacing
import java.util.Locale

@Composable
fun RequestsScreen(
    requests: List<BloodRequest>,
    nearbyRequests: List<BloodRequest>,
    matchedRequests: List<BloodRequest>,
    filterState: NearbyRequestsFilterState,
    errorMessage: String?,
    onTabSelected: (RequestsTab) -> Unit,
    onNearbyBloodGroupSelected: (BloodGroup?) -> Unit,
    onNearbyLocationQueryChange: (String) -> Unit,
    onClearNearbyFilters: () -> Unit,
    onBack: () -> Unit = {},
    onScrollChanged: (Boolean) -> Unit = {},
    onCreateNewClick: () -> Unit,
    onOpenRequestDetail: (String) -> Unit,
    onCancelRequestClick: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val listState = rememberLazyListState()
    val isScrolled by remember {
        derivedStateOf {
            listState.firstVisibleItemIndex > 0 || listState.firstVisibleItemScrollOffset > 20
        }
    }
    LaunchedEffect(isScrolled) {
        onScrollChanged(isScrolled)
    }

    LazyColumn(
        state = listState,
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(RedHopeSpacing.md),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.md)
    ) {
        item {
            RedHopeScreenHeader(
                title = LocalAppStrings.current.titleRequests,
                onBack = onBack
            )
        }

        if (errorMessage != null) {
            item {
                RedHopeErrorBanner(message = errorMessage)
            }
        }

        item {
            val countByTab = mapOf(
                RequestsTab.MY_REQUESTS to requests.size,
                RequestsTab.DONOR_ALERTS to matchedRequests.size,
                RequestsTab.NEARBY_REQUESTS to nearbyRequests.size
            )
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
            ) {
                RequestsTab.entries.forEach { tab ->
                    RedHopeSelectableChip(
                        label = "${tab.label} (${countByTab.getValue(tab)})",
                        selected = filterState.activeTab == tab,
                        onClick = { onTabSelected(tab) }
                    )
                }
            }
        }

        item {
            RedHopePrimaryButton(
                text = "New Emergency Blood Request",
                onClick = onCreateNewClick,
                modifier = Modifier.fillMaxWidth()
            )
        }

        if (filterState.activeTab == RequestsTab.DONOR_ALERTS) {
            if (matchedRequests.isEmpty()) {
                item {
                    RedHopeEmptyState(
                        title = "No donor alerts",
                        message = "When someone nearby needs blood you can give, the request appears here and you get a notification."
                    )
                }
            } else {
                items(items = matchedRequests, key = { it.id }) { request ->
                    BloodRequestCard(
                        request = request,
                        isNearbyCard = true,
                        onOpenDetail = { onOpenRequestDetail(request.id) },
                        onShareClick = { shareBloodRequest(context, request) },
                        onCancelClick = null
                    )
                }
            }
        } else if (filterState.activeTab == RequestsTab.MY_REQUESTS) {
            if (requests.isEmpty()) {
                item {
                    RedHopeEmptyState(
                        title = "No blood requests yet",
                        message = "Submit an emergency request to coordinate with nearby blood banks and donors.",
                        actionLabel = "Create Request",
                        onActionClick = onCreateNewClick
                    )
                }
            } else {
                items(items = requests, key = { it.id }) { request ->
                    BloodRequestCard(
                        request = request,
                        isNearbyCard = false,
                        onOpenDetail = { onOpenRequestDetail(request.id) },
                        onShareClick = { shareBloodRequest(context, request) },
                        onCancelClick = { onCancelRequestClick(request.id) }
                    )
                }
            }
        } else {
            item {
                RedHopeCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "Filter Nearby Requests",
                        style = MaterialTheme.typography.titleSmall
                    )
                    Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                    BloodGroupSelector(
                        selectedBloodGroup = filterState.selectedBloodGroup,
                        onSelect = onNearbyBloodGroupSelected,
                        includeAllOption = true
                    )
                    Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
                    RedHopeTextField(
                        value = filterState.locationQuery,
                        onValueChange = onNearbyLocationQueryChange,
                        label = "City, state, or hospital",
                        placeholder = "e.g., Bengaluru"
                    )
                    if (filterState.selectedBloodGroup != null || filterState.locationQuery.isNotBlank()) {
                        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
                        RedHopeTextButton(
                            text = "Clear filters",
                            onClick = onClearNearbyFilters
                        )
                    }
                }
            }

            if (nearbyRequests.isEmpty()) {
                item {
                    RedHopeEmptyState(
                        title = "No matching nearby requests",
                        message = "Try clearing filters or broadening your city search.",
                        actionLabel = "Clear Filters",
                        onActionClick = onClearNearbyFilters
                    )
                }
            } else {
                items(items = nearbyRequests, key = { it.id }) { request ->
                    BloodRequestCard(
                        request = request,
                        isNearbyCard = true,
                        onOpenDetail = { onOpenRequestDetail(request.id) },
                        onShareClick = { shareBloodRequest(context, request) },
                        onCancelClick = null
                    )
                }
            }
        }
    }
}

@Composable
private fun BloodRequestCard(
    request: BloodRequest,
    isNearbyCard: Boolean,
    onOpenDetail: () -> Unit,
    onShareClick: () -> Unit,
    onCancelClick: (() -> Unit)?
) {
    val statusTone = when (request.status) {
        RequestStatus.OPEN -> BadgeTone.WARNING
        RequestStatus.ACCEPTED -> BadgeTone.INFO
        RequestStatus.PARTIALLY_FULFILLED -> BadgeTone.INFO
        RequestStatus.FULFILLED -> BadgeTone.SUCCESS
        RequestStatus.CANCELLED -> BadgeTone.NEUTRAL
    }

    val urgencyTone = when (request.urgency) {
        RequestUrgency.CRITICAL -> BadgeTone.PRIMARY
        RequestUrgency.HIGH -> BadgeTone.WARNING
        RequestUrgency.NORMAL -> BadgeTone.NEUTRAL
    }

    RedHopeCard(
        onClick = onOpenDetail,
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "${request.bloodGroup.label} • ${request.unitsNeeded} unit(s)",
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.primary
                )
                Text(
                    text = request.patientName,
                    style = MaterialTheme.typography.bodyMedium
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.xs)) {
                RedHopeStatusBadge(text = request.urgency.displayName, tone = urgencyTone)
                RedHopeStatusBadge(text = request.status.displayName, tone = statusTone)
            }
        }

        if (!isNearbyCard) {
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            InventoryMatchBadge(match = request.inventoryMatch)
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        RedHopeDivider()
        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))

        if (request.hospitalName.isNotBlank()) {
            Text(
                text = request.hospitalName,
                style = MaterialTheme.typography.titleSmall
            )
        }
        Text(
            text = "${request.address}, ${request.city}, ${request.state}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = "Contact: ${request.contactPhone} • ${request.createdAtLabel}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            request.distanceKm?.let { km ->
                Text(
                    text = String.format(Locale.US, "%.1f km away", km),
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary
                )
            }
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(
                text = "Fulfilment: ${request.unitsFulfilled}/${request.unitsNeeded} units",
                style = MaterialTheme.typography.labelMedium
            )
            Text(
                text = "${request.responders.size} responder(s)",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
        RedHopeProgressBar(progress = request.fulfillmentProgress)

        request.myDonorResponse?.let { myResp ->
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            Text(
                text = "Your response: ${myResp.displayName}",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary
            )
        }

        request.matchedOrganizationName?.let { orgName ->
            Spacer(modifier = Modifier.height(RedHopeSpacing.xs))
            Text(
                text = "Matched organization: $orgName",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        Spacer(modifier = Modifier.height(RedHopeSpacing.sm))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
        ) {
            RedHopeOutlinedButton(
                text = if (isNearbyCard) "Respond / Details" else "Coordinate",
                onClick = onOpenDetail,
                modifier = Modifier.weight(1f)
            )
            RedHopeOutlinedButton(
                text = "Share",
                onClick = onShareClick
            )
            if (onCancelClick != null &&
                (request.status == RequestStatus.OPEN || request.status == RequestStatus.ACCEPTED)
            ) {
                RedHopeTextButton(
                    text = "Cancel",
                    onClick = onCancelClick
                )
            }
        }
    }
}

internal fun shareBloodRequest(context: Context, request: BloodRequest) {
    val shareIntent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_SUBJECT, "Blood Request: ${request.bloodGroup.label} in ${request.city}")
        putExtra(Intent.EXTRA_TEXT, ShareableRequestFormatter.format(request))
    }
    context.startActivity(Intent.createChooser(shareIntent, "Share Blood Request"))
}
