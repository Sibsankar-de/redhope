package com.redhope.app.domain.repository

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.Organization

interface OrganizationRepository {
    suspend fun searchOrganizations(
        bloodGroup: BloodGroup?,
        locationQuery: String
    ): List<Organization>

    suspend fun getOrganizationById(id: String): Organization?
}
