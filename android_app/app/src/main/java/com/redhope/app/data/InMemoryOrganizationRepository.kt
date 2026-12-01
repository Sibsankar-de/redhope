package com.redhope.app.data

import com.redhope.app.domain.model.AvailabilityLevel
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.repository.OrganizationRepository

class InMemoryOrganizationRepository(
    private val organizations: List<Organization> = SeedData.organizations
) : OrganizationRepository {

    override suspend fun searchOrganizations(
        bloodGroup: BloodGroup?,
        locationQuery: String
    ): List<Organization> {
        val query = locationQuery.trim().lowercase()

        return organizations
            .filter { org ->
                val matchesLocation = query.isEmpty() ||
                    org.city.lowercase().contains(query) ||
                    org.address.lowercase().contains(query) ||
                    org.name.lowercase().contains(query)

                val matchesBloodGroup = bloodGroup == null ||
                    org.availabilityFor(bloodGroup)?.let {
                        it.level != AvailabilityLevel.OUT_OF_STOCK && it.unitsAvailable > 0
                    } == true

                matchesLocation && matchesBloodGroup
            }
            .sortedBy { it.distanceKm }
    }

    override suspend fun getOrganizationById(id: String): Organization? =
        organizations.firstOrNull { it.id == id }
}
