package com.redhope.app.domain.repository

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.UserProfile
import kotlinx.coroutines.flow.StateFlow

interface ProfileRepository {
    val profile: StateFlow<UserProfile?>

    suspend fun updateProfile(
        fullName: String,
        phone: String,
        city: String,
        state: String,
        address: String
    ): Result<UserProfile>

    suspend fun registerAsDonor(
        bloodGroup: BloodGroup,
        lastDonationDate: String,
        medicalNotes: String
    ): Result<UserProfile>

    suspend fun updateDonorInfo(
        bloodGroup: BloodGroup,
        isAvailable: Boolean,
        lastDonationDate: String,
        medicalNotes: String
    ): Result<UserProfile>
}
