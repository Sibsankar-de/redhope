package com.redhope.app.domain.repository

import com.redhope.app.domain.model.DonationRecord
import com.redhope.app.domain.model.DonorStats
import com.redhope.app.domain.model.LogDonationInput
import kotlinx.coroutines.flow.StateFlow

interface DonorNetworkRepository {
    val donationHistory: StateFlow<List<DonationRecord>>

    val donorStats: StateFlow<DonorStats>

    suspend fun refreshDonationHistory(): Result<Unit>

    suspend fun logDonation(input: LogDonationInput): Result<DonationRecord>

    fun syncEligibility(lastDonationDate: String)
}
