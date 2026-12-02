package com.redhope.app.domain.repository

import com.redhope.app.domain.model.CommunityCampaign
import com.redhope.app.domain.model.DonationCamp
import kotlinx.coroutines.flow.StateFlow

interface CommunityRepository {
    val camps: StateFlow<List<DonationCamp>>

    val campaigns: StateFlow<List<CommunityCampaign>>

    suspend fun refreshCommunity(locationQuery: String = ""): Result<Unit>

    suspend fun registerForCamp(campId: String): Result<DonationCamp>

    suspend fun cancelCampRegistration(campId: String): Result<DonationCamp>

    suspend fun toggleCampReminder(campId: String, enabled: Boolean): Result<DonationCamp>

    suspend fun joinCampaign(campaignId: String): Result<CommunityCampaign>
}
