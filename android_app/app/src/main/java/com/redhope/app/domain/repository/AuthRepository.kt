package com.redhope.app.domain.repository

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.UserProfile
import kotlinx.coroutines.flow.StateFlow

interface AuthRepository {
    val currentUser: StateFlow<UserProfile?>

    suspend fun restoreSession()

    suspend fun login(email: String, password: String): Result<UserProfile>

    suspend fun register(
        fullName: String,
        email: String,
        phone: String,
        city: String,
        state: String,
        bloodGroup: BloodGroup?,
        password: String
    ): Result<UserProfile>

    suspend fun logout()
}
