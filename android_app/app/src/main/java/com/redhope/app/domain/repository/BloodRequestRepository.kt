package com.redhope.app.domain.repository

import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CreateBloodRequestInput
import kotlinx.coroutines.flow.StateFlow

interface BloodRequestRepository {
    val requests: StateFlow<List<BloodRequest>>

    suspend fun refreshRequests(): Result<Unit>

    suspend fun createRequest(input: CreateBloodRequestInput): Result<BloodRequest>

    suspend fun cancelRequest(requestId: String): Result<BloodRequest>
}
