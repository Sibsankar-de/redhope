package com.redhope.app.domain.repository

import com.redhope.app.domain.model.CommunityFeedback
import com.redhope.app.domain.model.EcosystemPartner
import com.redhope.app.domain.model.EcosystemPreferences
import com.redhope.app.domain.model.PartnerCategory
import com.redhope.app.domain.model.RegionalInitiative
import com.redhope.app.domain.model.SubmitFeedbackInput
import com.redhope.app.domain.model.VolunteerRole
import kotlinx.coroutines.flow.StateFlow

interface EcosystemRepository {
    val partners: StateFlow<List<EcosystemPartner>>

    val initiatives: StateFlow<List<RegionalInitiative>>

    val feedbackList: StateFlow<List<CommunityFeedback>>

    val preferences: StateFlow<EcosystemPreferences>

    suspend fun refreshEcosystem(
        regionQuery: String = "",
        category: PartnerCategory? = null
    ): Result<Unit>

    suspend fun volunteerForInitiative(
        initiativeId: String,
        role: VolunteerRole
    ): Result<RegionalInitiative>

    suspend fun leaveInitiativeVolunteer(initiativeId: String): Result<RegionalInitiative>

    suspend fun submitFeedback(input: SubmitFeedbackInput): Result<CommunityFeedback>

    suspend fun updatePreferences(preferences: EcosystemPreferences): Result<EcosystemPreferences>
}
