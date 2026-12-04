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
import com.redhope.app.data.remote.dto.UserProfileSummaryDto
import com.redhope.app.data.remote.dto.toDomain
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.DonorRegistration
import com.redhope.app.domain.model.Gender
import com.redhope.app.domain.model.UserActivitySummary
import com.redhope.app.domain.model.UserProfile
import com.redhope.app.domain.repository.AuthRepository
import com.redhope.app.domain.repository.ProfileRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString

@Serializable
private data class CachedUserSessionDto(
    val id: String,
    val fullName: String,
    val email: String,
    val phone: String = "",
    val city: String = "",
    val state: String = "",
    val address: String = "",
    val donor: DonorDto? = null
)

class RemoteAuthProfileRepository(
    private val apiClient: ApiClient,
    private val tokenStore: TokenStore
) : AuthRepository, ProfileRepository {

    private val _currentUser = MutableStateFlow(loadInitialSessionUser())
    override val currentUser: StateFlow<UserProfile?> = _currentUser.asStateFlow()
    override val profile: StateFlow<UserProfile?> = _currentUser.asStateFlow()

    private val _activitySummary = MutableStateFlow<UserActivitySummary?>(null)
    override val activitySummary: StateFlow<UserActivitySummary?> = _activitySummary.asStateFlow()

    override suspend fun restoreSession() {
        if (!tokenStore.isLoggedIn() && tokenStore.getToken().isNullOrBlank()) {
            tokenStore.saveCachedUserJson(null)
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
            onSuccess = { freshUser ->
                persistSessionUser(freshUser)
                _currentUser.value = freshUser
            },
            onFailure = { err ->
                if (err is ApiException && err.statusCode == 401) {
                    clearSessionState()
                }
            }
        )
    }

    override suspend fun login(email: String, password: String): Result<UserProfile> = runCatching {
        val identifier = email.trim()
        val requestDto = if (identifier.contains("@")) {
            LoginRequestDto(
                identifier = identifier.lowercase(),
                email = identifier.lowercase(),
                password = password
            )
        } else {
            LoginRequestDto(
                identifier = identifier,
                phone = identifier,
                password = password
            )
        }
        val body = apiClient.json.encodeToString(requestDto)
        val raw = apiClient.post("/api/v1/auth/login", body)
        val authResponse = apiClient.json.decodeFromString<AuthResponseDto>(raw)
        tokenStore.saveToken(authResponse.accessToken)
        val donor = fetchSelfDonorOrNull()
        val user = authResponse.user.toDomain(donorOverride = donor)
        persistSessionUser(user)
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
        password: String,
        latitude: Double?,
        longitude: Double?,
        age: Int?,
        gender: Gender?,
        addressLine: String,
        district: String,
        pincode: String
    ): Result<UserProfile> = runCatching {
        val body = apiClient.json.encodeToString(
            RegisterRequestDto(
                email = email.trim().lowercase().ifBlank { null },
                password = password,
                name = fullName.trim(),
                phone = phone.trim(),
                age = age,
                gender = gender?.apiValue,
                address = addressLine.trim().ifBlank { null },
                city = city.trim().ifBlank { null },
                district = district.trim().ifBlank { null },
                state = state.trim().ifBlank { null },
                pincode = pincode.trim().ifBlank { null },
                latitude = latitude,
                longitude = longitude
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
        persistSessionUser(user)
        user
    }

    override suspend fun logout() {
        clearSessionState()
    }

    override suspend fun refreshActivitySummary(): Result<UserActivitySummary> = runCatching {
        val raw = apiClient.get("/api/v1/users/me/summary")
        val summary = apiClient.json.decodeFromString<UserProfileSummaryDto>(raw).toDomain()
        _activitySummary.value = summary
        summary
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
        persistSessionUser(updated)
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
        persistSessionUser(updated)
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
        persistSessionUser(updated)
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

    private fun loadInitialSessionUser(): UserProfile? {
        if (!tokenStore.isLoggedIn()) return null
        val cachedJson = tokenStore.getCachedUserJson()
        if (!cachedJson.isNullOrBlank()) {
            runCatching {
                val cached = apiClient.json.decodeFromString<CachedUserSessionDto>(cachedJson)
                return UserProfile(
                    id = cached.id,
                    fullName = cached.fullName,
                    email = cached.email,
                    phone = cached.phone,
                    city = cached.city,
                    state = cached.state,
                    address = cached.address,
                    donorRegistration = cached.donor?.toDomain()
                )
            }
        }
        return UserProfile(
            id = "pending_session",
            fullName = "RedHope Member",
            email = "",
            phone = "",
            city = "",
            state = "",
            address = "",
            donorRegistration = null
        )
    }

    private fun persistSessionUser(user: UserProfile) {
        tokenStore.setLoggedIn(true)
        val donorDto = user.donorRegistration?.let {
            DonorDto(
                id = user.id,
                bloodGroup = it.bloodGroup.apiValue,
                isAvailable = it.isAvailable,
                lastDonationDate = it.lastDonationDate.ifBlank { null },
                medicalNotes = it.medicalNotes.ifBlank { null }
            )
        }
        val payload = apiClient.json.encodeToString(
            CachedUserSessionDto(
                id = user.id,
                fullName = user.fullName,
                email = user.email,
                phone = user.phone,
                city = user.city,
                state = user.state,
                address = user.address,
                donor = donorDto
            )
        )
        tokenStore.saveCachedUserJson(payload)
    }

    private fun clearSessionState() {
        tokenStore.saveToken(null)
        tokenStore.setLoggedIn(false)
        tokenStore.saveCachedUserJson(null)
        _currentUser.value = null
        _activitySummary.value = null
    }
}
