package com.redhope.app.data.remote

import com.redhope.app.data.local.LocalPhase2Store
import com.redhope.app.data.remote.dto.DonationRecordDto
import com.redhope.app.data.remote.dto.DonorSummaryDto
import com.redhope.app.data.remote.dto.LogMyDonationRequestDto
import com.redhope.app.data.remote.dto.LogMyDonationResponseDto
import com.redhope.app.data.remote.dto.PaginatedResponseDto
import com.redhope.app.domain.model.DonationRecord
import com.redhope.app.domain.model.DonorNetworkCalculator
import com.redhope.app.domain.model.DonorStats
import com.redhope.app.domain.model.LogDonationInput
import com.redhope.app.domain.repository.DonorNetworkRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.encodeToString
import java.io.IOException
import java.util.UUID

class RemoteDonorNetworkRepository(
    private val apiClient: ApiClient,
    private val localStore: LocalPhase2Store? = null
) : DonorNetworkRepository {

    private var lastKnownDonorDate: String = ""

    private val initialHistory = localStore?.loadDonationHistory().orEmpty()
    private val _donationHistory = MutableStateFlow(initialHistory)
    override val donationHistory: StateFlow<List<DonationRecord>> = _donationHistory.asStateFlow()

    private val _donorStats = MutableStateFlow(
        DonorNetworkCalculator.computeStats(initialHistory, lastKnownDonorDate)
    )
    override val donorStats: StateFlow<DonorStats> = _donorStats.asStateFlow()

    override suspend fun refreshDonationHistory(): Result<Unit> {
        val remoteHistoryResult = runCatching {
            val raw = apiClient.get("/api/v1/donations/me?limit=50")
            val page = apiClient.json.decodeFromString<PaginatedResponseDto<DonationRecordDto>>(raw)
            page.items.map { it.toDomain() }
        }

        return remoteHistoryResult.fold(
            onSuccess = { items ->
                _donationHistory.value = items
                localStore?.saveDonationHistory(items)

                val summaryResult = runCatching {
                    val rawSummary = apiClient.get("/api/v1/donations/me/summary")
                    apiClient.json.decodeFromString<DonorSummaryDto>(rawSummary)
                }
                _donorStats.value = summaryResult.getOrNull()?.toDomain(items)
                    ?: DonorNetworkCalculator.computeStats(items, lastKnownDonorDate)
                Result.success(Unit)
            },
            onFailure = { error ->
                if (error is ApiException && error.statusCode == 404) {
                    val localHistory = localStore?.loadDonationHistory().orEmpty()
                    _donationHistory.value = localHistory
                    recomputeStats()
                    Result.success(Unit)
                } else if (localStore != null && error is IOException) {
                    _donationHistory.value = localStore.loadDonationHistory()
                    recomputeStats()
                    Result.success(Unit)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    override suspend fun logDonation(input: LogDonationInput): Result<DonationRecord> {
        val remoteResult = runCatching {
            val body = apiClient.json.encodeToString(
                LogMyDonationRequestDto(
                    bloodGroup = input.bloodGroup.apiValue,
                    unitsDonated = input.unitsDonated,
                    donationDate = input.donationDate.trim().ifBlank { null },
                    organizationName = input.organizationName.trim().ifBlank { null },
                    city = input.city.trim().ifBlank { null },
                    campName = input.campName.trim().ifBlank { null },
                    notes = input.notes.trim().ifBlank { null }
                )
            )
            val raw = apiClient.post("/api/v1/donations/me", body)
            val dto = apiClient.json.decodeFromString<LogMyDonationResponseDto>(raw).record
            dto.toDomain().let { mapped ->
                if (mapped.organizationName == "Verified Blood Bank" && input.organizationName.isNotBlank()) {
                    mapped.copy(
                        organizationName = input.organizationName.trim(),
                        city = input.city.trim(),
                        campName = input.campName.trim().ifBlank { null }
                    )
                } else {
                    mapped
                }
            }
        }

        return remoteResult.fold(
            onSuccess = { record ->
                val updated = listOf(record) + _donationHistory.value
                _donationHistory.value = updated
                localStore?.saveDonationHistory(updated)
                recomputeStats()
                Result.success(record)
            },
            onFailure = { error ->
                if (localStore != null && ((error is ApiException && error.statusCode in setOf(404, 405, 501)) || error is IOException)) {
                    val record = DonationRecord(
                        id = "don-${UUID.randomUUID()}",
                        donationDate = input.donationDate.trim(),
                        organizationName = input.organizationName.trim(),
                        city = input.city.trim(),
                        bloodGroup = input.bloodGroup,
                        unitsDonated = input.unitsDonated,
                        campName = input.campName.trim().ifBlank { null },
                        notes = input.notes.trim()
                    )
                    val updated = listOf(record) + _donationHistory.value
                    _donationHistory.value = updated
                    localStore.saveDonationHistory(updated)
                    recomputeStats()
                    Result.success(record)
                } else {
                    Result.failure(error)
                }
            }
        )
    }

    override fun syncEligibility(lastDonationDate: String) {
        lastKnownDonorDate = lastDonationDate
        recomputeStats()
    }

    private fun recomputeStats() {
        _donorStats.value = DonorNetworkCalculator.computeStats(
            history = _donationHistory.value,
            lastDonationDateFallback = lastKnownDonorDate
        )
    }
}
