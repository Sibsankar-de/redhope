package com.redhope.app.data.remote

import com.redhope.app.data.remote.dto.BloodRequestDto
import com.redhope.app.data.remote.dto.CreateBloodRequestDto
import com.redhope.app.data.remote.dto.PaginatedResponseDto
import com.redhope.app.data.remote.dto.toDomain
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.repository.BloodRequestRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.serialization.encodeToString

class RemoteBloodRequestRepository(
    private val apiClient: ApiClient
) : BloodRequestRepository {

    private val _requests = MutableStateFlow<List<BloodRequest>>(emptyList())
    override val requests: StateFlow<List<BloodRequest>> = _requests.asStateFlow()

    override suspend fun refreshRequests(): Result<Unit> = runCatching {
        val raw = apiClient.get("/api/v1/requests/me?limit=50")
        val page = apiClient.json.decodeFromString<PaginatedResponseDto<BloodRequestDto>>(raw)
        _requests.value = page.items.map { it.toDomain() }
    }

    override suspend fun createRequest(input: CreateBloodRequestInput): Result<BloodRequest> = runCatching {
        val dto = CreateBloodRequestDto(
            patientName = input.patientName.trim(),
            bloodGroup = input.bloodGroup.apiValue,
            unitsRequired = input.unitsNeeded,
            urgency = input.urgency.apiValue,
            hospitalName = input.hospitalName.trim().ifBlank { null },
            address = input.address.trim(),
            city = input.city.trim(),
            state = input.state.trim(),
            contactPhone = input.contactPhone.trim(),
            notes = input.notes.trim().ifBlank { null },
            targetOrganizationId = input.targetOrganizationId
        )
        val raw = apiClient.post("/api/v1/requests", apiClient.json.encodeToString(dto))
        val created = apiClient.json.decodeFromString<BloodRequestDto>(raw).toDomain()
        _requests.update { listOf(created) + it }
        created
    }

    override suspend fun cancelRequest(requestId: String): Result<BloodRequest> = runCatching {
        val raw = apiClient.patch("/api/v1/requests/$requestId/cancel")
        val updated = apiClient.json.decodeFromString<BloodRequestDto>(raw).toDomain()
        _requests.update { items ->
            items.map { if (it.id == requestId) updated else it }
        }
        updated
    }
}
