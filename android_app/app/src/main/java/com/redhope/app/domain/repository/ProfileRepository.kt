package com.redhope.app.domain.repository

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.UserActivitySummary
import com.redhope.app.domain.model.UserProfile
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

interface ProfileRepository {
    val profile: StateFlow<UserProfile?>
    val activitySummary: StateFlow<UserActivitySummary?>
        get() = MutableStateFlow(null)

    suspend fun refreshActivitySummary(): Result<UserActivitySummary> =
        Result.success(UserActivitySummary())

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
