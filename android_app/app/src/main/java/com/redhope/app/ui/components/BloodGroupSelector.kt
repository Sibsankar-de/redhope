package com.redhope.app.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.ui.theme.RedHopeSpacing

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun BloodGroupSelector(
    selectedBloodGroup: BloodGroup?,
    onSelect: (BloodGroup?) -> Unit,
    modifier: Modifier = Modifier,
    includeAllOption: Boolean = false
) {
    FlowRow(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm),
        verticalArrangement = Arrangement.spacedBy(RedHopeSpacing.sm)
    ) {
        if (includeAllOption) {
            RedHopeSelectableChip(
                label = "All",
                selected = selectedBloodGroup == null,
                onClick = { onSelect(null) }
            )
        }
        BloodGroup.entries.forEach { group ->
            RedHopeSelectableChip(
                label = group.label,
                selected = selectedBloodGroup == group,
                onClick = { onSelect(group) }
            )
        }
    }
}
