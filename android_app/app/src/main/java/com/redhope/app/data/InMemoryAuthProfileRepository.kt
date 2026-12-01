package com.redhope.app.data

import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.DonorRegistration
import com.redhope.app.domain.model.UserProfile
import com.redhope.app.domain.repository.AuthRepository
import com.redhope.app.domain.repository.ProfileRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.util.UUID

class InMemoryAuthProfileRepository(
    startSignedIn: Boolean = false
) : AuthRepository, ProfileRepository {

    private data class StoredAccount(
        val password: String,
        val profile: UserProfile
    )

    private val accounts = mutableMapOf(
        SeedData.demoUser.email.lowercase() to StoredAccount(
            password = "password123",
            profile = SeedData.demoUser
        )
    )

    private val _currentUser = MutableStateFlow(
        if (startSignedIn) SeedData.demoUser else null
    )
    override val currentUser: StateFlow<UserProfile?> = _currentUser.asStateFlow()
    override val profile: StateFlow<UserProfile?> = _currentUser.asStateFlow()

    override suspend fun login(email: String, password: String): Result<UserProfile> {
        val normalizedEmail = email.trim().lowercase()
        val account = accounts[normalizedEmail]
            ?: return Result.failure(IllegalArgumentException("No account found for $normalizedEmail."))

        if (account.password != password) {
            return Result.failure(IllegalArgumentException("Incorrect password."))
        }

        _currentUser.value = account.profile
        return Result.success(account.profile)
    }

    override suspend fun register(
        fullName: String,
        email: String,
        phone: String,
        city: String,
        bloodGroup: BloodGroup?,
        password: String
    ): Result<UserProfile> {
        val normalizedEmail = email.trim().lowercase()
        if (accounts.containsKey(normalizedEmail)) {
            return Result.failure(IllegalStateException("An account with this email already exists."))
        }

        val newUser = UserProfile(
            id = "user-${UUID.randomUUID().toString().take(8)}",
            fullName = fullName.trim(),
            email = normalizedEmail,
            phone = phone.trim(),
            city = city.trim(),
            bloodGroup = bloodGroup,
            donorRegistration = null
        )
        accounts[normalizedEmail] = StoredAccount(password = password, profile = newUser)
        _currentUser.value = newUser
        return Result.success(newUser)
    }

    override suspend fun logout() {
        _currentUser.value = null
    }

    override suspend fun updateProfile(
        fullName: String,
        phone: String,
        city: String,
        bloodGroup: BloodGroup?
    ): Result<UserProfile> {
        val current = _currentUser.value
            ?: return Result.failure(IllegalStateException("User is not signed in."))

        val updated = current.copy(
            fullName = fullName.trim(),
            phone = phone.trim(),
            city = city.trim(),
            bloodGroup = bloodGroup
        )
        persistProfile(updated)
        return Result.success(updated)
    }

    override suspend fun registerAsDonor(
        bloodGroup: BloodGroup,
        lastDonationDate: String,
        medicalNotes: String
    ): Result<UserProfile> {
        val current = _currentUser.value
            ?: return Result.failure(IllegalStateException("User is not signed in."))

        val updated = current.copy(
            bloodGroup = bloodGroup,
            donorRegistration = DonorRegistration(
                isRegistered = true,
                isAvailable = true,
                lastDonationDate = lastDonationDate.trim(),
                medicalNotes = medicalNotes.trim()
            )
        )
        persistProfile(updated)
        return Result.success(updated)
    }

    override suspend fun updateDonorInfo(
        bloodGroup: BloodGroup,
        isAvailable: Boolean,
        lastDonationDate: String,
        medicalNotes: String
    ): Result<UserProfile> {
        val current = _currentUser.value
            ?: return Result.failure(IllegalStateException("User is not signed in."))

        val updated = current.copy(
            bloodGroup = bloodGroup,
            donorRegistration = DonorRegistration(
                isRegistered = true,
                isAvailable = isAvailable,
                lastDonationDate = lastDonationDate.trim(),
                medicalNotes = medicalNotes.trim()
            )
        )
        persistProfile(updated)
        return Result.success(updated)
    }

    private fun persistProfile(updated: UserProfile) {
        val existing = accounts[updated.email.lowercase()]
        if (existing != null) {
            accounts[updated.email.lowercase()] = existing.copy(profile = updated)
        }
        _currentUser.value = updated
    }
}
