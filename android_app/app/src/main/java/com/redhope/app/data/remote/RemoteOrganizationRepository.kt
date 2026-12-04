package com.redhope.app.data.remote

import com.redhope.app.data.remote.dto.BloodSearchItemDto
import com.redhope.app.data.remote.dto.OrganizationDetailDto
import com.redhope.app.data.remote.dto.OrganizationSummaryDto
import com.redhope.app.data.remote.dto.PaginatedResponseDto
import com.redhope.app.data.remote.dto.toDomain
import com.redhope.app.domain.model.AvailabilityLevel
import com.redhope.app.domain.model.BloodAvailability
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.repository.OrganizationRepository
import java.net.URLEncoder
import java.nio.charset.StandardCharsets

class RemoteOrganizationRepository(
    private val apiClient: ApiClient
) : OrganizationRepository {

    override suspend fun searchOrganizations(
        bloodGroup: BloodGroup?,
        locationQuery: String,
        latitude: Double?,
        longitude: Double?,
        radiusKm: Double?
    ): List<Organization> {
        val trimmedQuery = locationQuery.trim()
        return if (bloodGroup != null) {
            searchByBloodGroup(bloodGroup, trimmedQuery, latitude, longitude, radiusKm)
        } else {
            discoverOrganizations(trimmedQuery, latitude, longitude, radiusKm)
        }
    }

    override suspend fun getOrganizationById(id: String): Organization? {
        val encodedId = encode(id)
        val raw = apiClient.get("/api/v1/organizations/$encodedId")
        val dto = apiClient.json.decodeFromString<OrganizationDetailDto>(raw)
        return dto.toDomain()
    }

    private suspend fun discoverOrganizations(
        query: String,
        latitude: Double?,
        longitude: Double?,
        radiusKm: Double?
    ): List<Organization> {
        val params = buildList {
            add("limit=50")
            if (query.isNotEmpty()) {
                add("q=${encode(query)}")
            }
            if (latitude != null && longitude != null) {
                add("lat=$latitude")
                add("lng=$longitude")
                if (radiusKm != null) add("radiusKm=$radiusKm")
            }
        }.joinToString("&")

        val raw = apiClient.get("/api/v1/organizations?$params")
        val page = apiClient.json.decodeFromString<PaginatedResponseDto<OrganizationSummaryDto>>(raw)
        return page.items.map { it.toDomain() }
    }

    private suspend fun searchByBloodGroup(
        bloodGroup: BloodGroup,
        cityQuery: String,
        latitude: Double?,
        longitude: Double?,
        radiusKm: Double?
    ): List<Organization> {
        val params = buildList {
            add("bloodGroup=${encode(bloodGroup.apiValue)}")
            add("limit=50")
            if (cityQuery.isNotEmpty()) {
                add("city=${encode(cityQuery)}")
            }
            if (latitude != null && longitude != null) {
                add("lat=$latitude")
                add("lng=$longitude")
                if (radiusKm != null) add("radiusKm=$radiusKm")
            }
        }.joinToString("&")

        val raw = apiClient.get("/api/v1/blood/search?$params")
        val page = apiClient.json.decodeFromString<PaginatedResponseDto<BloodSearchItemDto>>(raw)

        return page.items.map { item ->
            val group = BloodGroup.fromApiValue(item.bloodGroup) ?: bloodGroup
            val availability = BloodAvailability(
                bloodGroup = group,
                unitsAvailable = item.unitsAvailable,
                level = AvailabilityLevel.fromApiValue(item.status)
            )
            item.organization.toDomain(
                inventory = listOf(availability),
                updatedAtLabel = item.updatedAt?.take(10)?.let { "Updated $it" } ?: "Verified"
            ).copy(distanceKm = item.distanceKm)
        }
    }

    private fun encode(value: String): String =
        URLEncoder.encode(value, StandardCharsets.UTF_8.name())
}
