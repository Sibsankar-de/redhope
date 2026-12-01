package com.redhope.app.domain.repository

import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CreateBloodRequestInput
import kotlinx.coroutines.flow.StateFlow

interface BloodRequestRepository {
    val requests: StateFlow<List<BloodRequest>>

    suspend fun createRequest(input: CreateBloodRequestInput): Result<BloodRequest>

    suspend fun cancelRequest(requestId: String): Result<BloodRequest>

    suspend fun advanceRequestStatus(requestId: String): Result<BloodRequest>
}
