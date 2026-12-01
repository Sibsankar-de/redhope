package com.redhope.app.data.remote

import com.redhope.app.data.local.TokenStore
import com.redhope.app.data.remote.dto.AuthResponseDto
import com.redhope.app.data.remote.dto.DonorDto
import com.redhope.app.data.remote.dto.LoginRequestDto
import com.redhope.app.data.remote.dto.RegisterDonorRequestDto
import com.redhope.app.data.remote.dto.RegisterRequestDto
import com.redhope.app.data.remote.dto.UpdateDonorRequestDto
import com.redhope.app.data.remote.dto.UpdateProfileRequestDto
import com.redhope.app.data.remote.dto.UserDto
import com.redhope.app.data.remote.dto.toDomain
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.DonorRegistration
import com.redhope.app.domain.model.UserProfile
import com.redhope.app.domain.repository.AuthRepository
import com.redhope.app.domain.repository.ProfileRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.encodeToString

class RemoteAuthProfileRepository(
    private val apiClient: ApiClient,
    private val tokenStore: TokenStore
) : AuthRepository, ProfileRepository {

    private val _currentUser = MutableStateFlow<UserProfile?>(null)
    override val currentUser: StateFlow<UserProfile?> = _currentUser.asStateFlow()
    override val profile: StateFlow<UserProfile?> = _currentUser.asStateFlow()

    override suspend fun restoreSession() {
        if (tokenStore.getToken().isNullOrBlank()) {
            _currentUser.value = null
            return
        }

        val result = runCatching {
            val rawUser = apiClient.get("/api/v1/auth/me")
            val userDto = apiClient.json.decodeFromString<UserDto>(rawUser)
            val donor = fetchSelfDonorOrNull()
            userDto.toDomain(donorOverride = donor)
        }

        result.fold(
            onSuccess = { _currentUser.value = it },
            onFailure = { err ->
                if (err is ApiException && err.statusCode == 401) {
                    tokenStore.saveToken(null)
                    _currentUser.value = null
                }
            }
        )
    }

    override suspend fun login(email: String, password: String): Result<UserProfile> = runCatching {
        val body = apiClient.json.encodeToString(
            LoginRequestDto(email = email.trim().lowercase(), password = password)
        )
        val raw = apiClient.post("/api/v1/auth/login", body)
        val authResponse = apiClient.json.decodeFromString<AuthResponseDto>(raw)
        tokenStore.saveToken(authResponse.accessToken)
        val donor = fetchSelfDonorOrNull()
        val user = authResponse.user.toDomain(donorOverride = donor)
        _currentUser.value = user
        user
    }

    override suspend fun register(
        fullName: String,
        email: String,
        phone: String,
        city: String,
        state: String,
        bloodGroup: BloodGroup?,
        password: String
    ): Result<UserProfile> = runCatching {
        val body = apiClient.json.encodeToString(
            RegisterRequestDto(
                email = email.trim().lowercase(),
                password = password,
                name = fullName.trim(),
                phone = phone.trim().ifBlank { null },
                city = city.trim().ifBlank { null },
                state = state.trim().ifBlank { null }
            )
        )
        val raw = apiClient.post("/api/v1/auth/register", body)
        val authResponse = apiClient.json.decodeFromString<AuthResponseDto>(raw)
        tokenStore.saveToken(authResponse.accessToken)

        var user = authResponse.user.toDomain()
        if (bloodGroup != null) {
            val donor = registerDonorInternal(
                bloodGroup = bloodGroup,
                lastDonationDate = "",
                medicalNotes = ""
            )
            user = user.copy(donorRegistration = donor)
        }
        _currentUser.value = user
        user
    }

    override suspend fun logout() {
        tokenStore.saveToken(null)
        _currentUser.value = null
    }

    override suspend fun updateProfile(
        fullName: String,
        phone: String,
        city: String,
        state: String,
        address: String
    ): Result<UserProfile> = runCatching {
        val current = _currentUser.value
            ?: throw IllegalStateException("User is not signed in.")

        val body = apiClient.json.encodeToString(
            UpdateProfileRequestDto(
                name = fullName.trim(),
                phone = phone.trim().ifBlank { null },
                city = city.trim().ifBlank { null },
                state = state.trim().ifBlank { null },
                address = address.trim().ifBlank { null }
            )
        )
        val raw = apiClient.patch("/api/v1/users/me", body)
        val updatedDto = apiClient.json.decodeFromString<UserDto>(raw)
        val updated = updatedDto.toDomain(donorOverride = current.donorRegistration)
        _currentUser.value = updated
        updated
    }

    override suspend fun registerAsDonor(
        bloodGroup: BloodGroup,
        lastDonationDate: String,
        medicalNotes: String
    ): Result<UserProfile> = runCatching {
        val current = _currentUser.value
            ?: throw IllegalStateException("User is not signed in.")
        val donor = registerDonorInternal(bloodGroup, lastDonationDate, medicalNotes)
        val updated = current.copy(donorRegistration = donor)
        _currentUser.value = updated
        updated
    }

    override suspend fun updateDonorInfo(
        bloodGroup: BloodGroup,
        isAvailable: Boolean,
        lastDonationDate: String,
        medicalNotes: String
    ): Result<UserProfile> = runCatching {
        val current = _currentUser.value
            ?: throw IllegalStateException("User is not signed in.")

        val body = apiClient.json.encodeToString(
            UpdateDonorRequestDto(
                bloodGroup = bloodGroup.apiValue,
                isAvailable = isAvailable,
                lastDonationDate = lastDonationDate.trim().ifBlank { null },
                medicalNotes = medicalNotes.trim().ifBlank { null }
            )
        )
        val raw = apiClient.patch("/api/v1/donors/me", body)
        val donorDto = apiClient.json.decodeFromString<DonorDto>(raw)
        val updated = current.copy(donorRegistration = donorDto.toDomain())
        _currentUser.value = updated
        updated
    }

    private suspend fun registerDonorInternal(
        bloodGroup: BloodGroup,
        lastDonationDate: String,
        medicalNotes: String
    ): DonorRegistration? {
        val body = apiClient.json.encodeToString(
            RegisterDonorRequestDto(
                bloodGroup = bloodGroup.apiValue,
                isAvailable = true,
                lastDonationDate = lastDonationDate.trim().ifBlank { null },
                medicalNotes = medicalNotes.trim().ifBlank { null }
            )
        )
        val raw = apiClient.post("/api/v1/donors/register", body)
        return apiClient.json.decodeFromString<DonorDto>(raw).toDomain()
    }

    private suspend fun fetchSelfDonorOrNull(): DonorRegistration? =
        runCatching {
            val raw = apiClient.get("/api/v1/donors/me")
            apiClient.json.decodeFromString<DonorDto>(raw).toDomain()
        }.getOrNull()
}
