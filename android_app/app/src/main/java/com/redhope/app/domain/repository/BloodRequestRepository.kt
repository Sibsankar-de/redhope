package com.redhope.app.domain.repository

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.RequestFlagReason
import com.redhope.app.domain.model.RequestStatus
import kotlinx.coroutines.flow.StateFlow

interface BloodRequestRepository {
    val requests: StateFlow<List<BloodRequest>>

    val nearbyRequests: StateFlow<List<BloodRequest>>

    /** Open requests the signed-in donor was alerted to or matches. */
    val matchedRequests: StateFlow<List<BloodRequest>>

    suspend fun refreshRequests(): Result<Unit>

    suspend fun refreshNearbyRequests(
        bloodGroup: BloodGroup? = null,
        locationQuery: String = ""
    ): Result<Unit>

    suspend fun refreshMatchedRequests(): Result<Unit>

    /** Fetches one request the user may view but that is not in any loaded list. */
    suspend fun loadRequest(requestId: String): Result<BloodRequest>

    /** Replaces the donor responders on one of the user's own requests with the server's. */
    suspend fun refreshDonorResponses(requestId: String): Result<Unit>

    suspend fun createRequest(input: CreateBloodRequestInput): Result<BloodRequest>

    suspend fun cancelRequest(requestId: String): Result<BloodRequest>

    suspend fun respondToRequest(
        requestId: String,
        status: DonorResponseStatus,
        unitsCommitted: Int,
        message: String
    ): Result<BloodRequest>

    suspend fun addProgressUpdate(
        requestId: String,
        title: String,
        description: String,
        newStatus: RequestStatus? = null
    ): Result<BloodRequest>

    suspend fun refreshRequestUpdates(requestId: String): Result<Unit> = Result.success(Unit)

    suspend fun flagRequest(
        requestId: String,
        reason: RequestFlagReason,
        details: String = ""
    ): Result<BloodRequest> = Result.failure(UnsupportedOperationException("Flagging not supported"))
}
