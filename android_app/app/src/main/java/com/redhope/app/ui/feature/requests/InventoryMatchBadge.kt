package com.redhope.app.ui.feature.requests

import androidx.compose.runtime.Composable
import com.redhope.app.domain.model.InventoryMatch
import com.redhope.app.ui.components.BadgeTone
import com.redhope.app.ui.components.RedHopeStatusBadge

private val INVENTORY_MATCH_TONES: Map<InventoryMatch, BadgeTone> = mapOf(
    InventoryMatch.PENDING to BadgeTone.NEUTRAL,
    InventoryMatch.AVAILABLE to BadgeTone.SUCCESS,
    InventoryMatch.PARTIAL to BadgeTone.WARNING,
    InventoryMatch.UNAVAILABLE to BadgeTone.PRIMARY
)

/** Whether nearby blood banks could cover the request when it was dispatched. */
@Composable
fun InventoryMatchBadge(match: InventoryMatch) {
    RedHopeStatusBadge(
        text = match.displayName,
        tone = INVENTORY_MATCH_TONES.getValue(match)
    )
}
