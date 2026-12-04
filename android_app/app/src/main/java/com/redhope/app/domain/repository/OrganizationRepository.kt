package com.redhope.app.domain.repository

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.Organization

interface OrganizationRepository {
    suspend fun searchOrganizations(
        bloodGroup: BloodGroup?,
        locationQuery: String,
        latitude: Double? = null,
        longitude: Double? = null,
        radiusKm: Double? = null
    ): List<Organization>

    suspend fun getOrganizationById(id: String): Organization?
}
