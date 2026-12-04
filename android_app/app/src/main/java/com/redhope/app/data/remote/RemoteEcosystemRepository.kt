package com.redhope.app.data.remote

import com.redhope.app.data.local.LocalEcosystemStore
import com.redhope.app.data.remote.dto.ApplyVolunteerRequestDto
import com.redhope.app.data.remote.dto.CreateFeedbackRequestDto
import com.redhope.app.data.remote.dto.ExternalSourceDto
import com.redhope.app.data.remote.dto.FeedbackDto
import com.redhope.app.data.remote.dto.FeedbackListResponseDto
import com.redhope.app.data.remote.dto.OutreachResponseDto
import com.redhope.app.data.remote.dto.VolunteerParticipationResponseDto
import com.redhope.app.domain.model.CommunityFeedback
import com.redhope.app.domain.model.EcosystemPartner
import com.redhope.app.domain.model.EcosystemPreferences
import com.redhope.app.domain.model.FeedbackTargetType
import com.redhope.app.domain.model.OrganizationType
import com.redhope.app.domain.model.PartnerCategory
import com.redhope.app.domain.model.RegionalInitiative
import com.redhope.app.domain.model.SubmitFeedbackInput
import com.redhope.app.domain.model.VerificationTier
import com.redhope.app.domain.model.VolunteerRole
import com.redhope.app.domain.repository.EcosystemRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.encodeToString
import java.io.IOException
import java.net.URLEncoder
import java.util.UUID

class RemoteEcosystemRepository(
    private val localStore: LocalEcosystemStore? = null,
    private val apiClient: ApiClient? = null
) : EcosystemRepository {

    private val _partners = MutableStateFlow(localStore?.loadPartners().orEmpty())
    override val partners: StateFlow<List<EcosystemPartner>> = _partners.asStateFlow()

    private val _initiatives = MutableStateFlow(localStore?.loadInitiatives().orEmpty())
    override val initiatives: StateFlow<List<RegionalInitiative>> = _initiatives.asStateFlow()

    private val _feedbackList = MutableStateFlow(localStore?.loadFeedback().orEmpty())
    override val feedbackList: StateFlow<List<CommunityFeedback>> = _feedbackList.asStateFlow()

    private val _preferences = MutableStateFlow(localStore?.loadPreferences() ?: EcosystemPreferences())
    override val preferences: StateFlow<EcosystemPreferences> = _preferences.asStateFlow()

    override suspend fun refreshEcosystem(
        regionQuery: String,
        category: PartnerCategory?
    ): Result<Unit> = runCatching {
        val query = regionQuery.trim().lowercase()
        val encodedQuery = if (query.isNotEmpty()) URLEncoder.encode(query, "UTF-8") else ""

        val remoteSources = apiClient?.let { client ->
            runCatching {
                val raw = client.get("/api/v1/ecosystem/sources")
                client.json.decodeFromString<List<ExternalSourceDto>>(raw).map { it.toPartner() }
            }.getOrNull()
        }

        val remoteOutreach = apiClient?.let { client ->
            runCatching {
                val path = if (encodedQuery.isNotEmpty()) {
                    "/api/v1/community/outreach?city=$encodedQuery&limit=20"
                } else {
                    "/api/v1/community/outreach?limit=20"
                }
                val raw = client.get(path)
                client.json.decodeFromString<OutreachResponseDto>(raw)
            }.getOrNull()
        }

        val remoteFeedback = apiClient?.let { client ->
            runCatching {
                val raw = client.get("/api/v1/trust/feedback?limit=20")
                client.json.decodeFromString<FeedbackListResponseDto>(raw).items.map { it.toDomain() }
            }.getOrNull()
        }

        val outreachPartners = remoteOutreach?.organizations?.map { org ->
            EcosystemPartner(
                id = org.id,
                name = org.name,
                category = when (org.type.uppercase()) {
                    "HOSPITAL" -> PartnerCategory.HOSPITAL
                    "NGO" -> PartnerCategory.NGO
                    "BLOOD_BANK" -> PartnerCategory.BLOOD_BANK
                    else -> PartnerCategory.COMMUNITY_ORG
                },
                city = org.city,
                state = org.state,
                regionCoverage = "${org.city}, ${org.state}",
                verificationTier = VerificationTier.VERIFIED_PARTNER,
                isAuthorisedSource = true,
                isGovtIntegrated = false,
                isRuralReach = true,
                freshnessMinutesAgo = 30,
                contactPhone = org.phone,
                integrationNotes = "Verified rural & community outreach organization."
            )
        }.orEmpty()

        val allPartners = if (remoteSources != null || remoteOutreach != null) {
            (remoteSources.orEmpty() + outreachPartners).also {
                localStore?.savePartners(it)
            }
        } else {
            localStore?.loadPartners().orEmpty()
        }

        _partners.value = allPartners.filter { partner ->
            val matchesCategory = category == null || partner.category == category
            val matchesRegion = query.isEmpty() ||
                partner.city.lowercase().contains(query) ||
                partner.state.lowercase().contains(query) ||
                partner.regionCoverage.lowercase().contains(query) ||
                partner.name.lowercase().contains(query)
            matchesCategory && matchesRegion
        }

        val remoteInitiatives = remoteOutreach?.let { outreach ->
            outreach.campaigns.map { c ->
                RegionalInitiative(
                    id = c.id,
                    title = c.title,
                    regionLabel = "${c.city} Outreach",
                    city = c.city,
                    state = c.state ?: "India",
                    partnerOrganizationName = c.organization?.name ?: "RedHope Partner",
                    partnerType = OrganizationType.NGO,
                    focusArea = c.summary ?: "Rural blood donation outreach",
                    targetDonors = c.targetUnits,
                    volunteersCount = 0,
                    isRuralOutreach = true
                )
            } + outreach.camps.map { camp ->
                RegionalInitiative(
                    id = camp.id,
                    title = camp.title,
                    regionLabel = "${camp.city} Camp",
                    city = camp.city,
                    state = camp.state ?: "India",
                    partnerOrganizationName = camp.organization?.name ?: "RedHope Partner",
                    partnerType = OrganizationType.BLOOD_BANK,
                    focusArea = "Rural mobile blood donation camp",
                    targetDonors = camp.capacity,
                    volunteersCount = 0,
                    isRuralOutreach = true
                )
            }
        }.orEmpty()

        val existingInitiatives = (_initiatives.value.ifEmpty { localStore?.loadInitiatives().orEmpty() })
            .associateBy { it.id }

        val allInitiatives = if (remoteOutreach != null) {
            remoteInitiatives.map { item ->
                val existing = existingInitiatives[item.id]
                if (existing != null && existing.isVolunteering) {
                    item.copy(
                        isVolunteering = true,
                        myVolunteerRole = existing.myVolunteerRole,
                        volunteerParticipationId = existing.volunteerParticipationId,
                        volunteersCount = maxOf(item.volunteersCount, existing.volunteersCount)
                    )
                } else {
                    item
                }
            }.also { localStore?.saveInitiatives(it) }
        } else {
            localStore?.loadInitiatives().orEmpty()
        }
        _initiatives.value = if (query.isEmpty()) {
            allInitiatives
        } else {
            allInitiatives.filter {
                it.city.lowercase().contains(query) ||
                    it.state.lowercase().contains(query) ||
                    it.regionLabel.lowercase().contains(query) ||
                    it.title.lowercase().contains(query)
            }
        }

        _feedbackList.value = if (remoteFeedback != null) {
            remoteFeedback.also { localStore?.saveFeedback(it) }
        } else {
            localStore?.loadFeedback().orEmpty()
        }
        _preferences.value = localStore?.loadPreferences() ?: _preferences.value
    }

    override suspend fun volunteerForInitiative(
        initiativeId: String,
        role: VolunteerRole
    ): Result<RegionalInitiative> {
        val all = _initiatives.value.ifEmpty { localStore?.loadInitiatives().orEmpty() }
        val target = all.firstOrNull { it.id == initiativeId }
            ?: return Result.failure(IllegalArgumentException("Initiative not found."))

        val remoteResult = apiClient?.let { client ->
            runCatching {
                val body = client.json.encodeToString(
                    ApplyVolunteerRequestDto(
                        role = role.displayName,
                        isRuralOutreach = target.isRuralOutreach,
                        notes = "Initiative: ${target.title}"
                    )
                )
                val raw = client.post("/api/v1/community/volunteers/apply", body)
                client.json.decodeFromString<VolunteerParticipationResponseDto>(raw).id
            }
        }

        if (remoteResult != null && remoteResult.isFailure) {
            val error = remoteResult.exceptionOrNull()
            if (error != null && !isUnavailable(error)) {
                return Result.failure(error)
            }
        }

        val updated = target.copy(
            isVolunteering = true,
            myVolunteerRole = role,
            volunteerParticipationId = remoteResult?.getOrNull() ?: target.volunteerParticipationId,
            volunteersCount = if (target.isVolunteering) target.volunteersCount else target.volunteersCount + 1
        )
        val saved = all.map { if (it.id == initiativeId) updated else it }
        localStore?.saveInitiatives(saved)
        _initiatives.value = saved
        return Result.success(updated)
    }

    override suspend fun leaveInitiativeVolunteer(initiativeId: String): Result<RegionalInitiative> {
        val all = _initiatives.value.ifEmpty { localStore?.loadInitiatives().orEmpty() }
        val target = all.firstOrNull { it.id == initiativeId }
            ?: return Result.failure(IllegalArgumentException("Initiative not found."))

        val participationId = target.volunteerParticipationId
        if (!participationId.isNullOrBlank()) {
            val remoteResult = apiClient?.let { client ->
                runCatching { client.delete("/api/v1/community/volunteers/$participationId") }
            }
            if (remoteResult != null && remoteResult.isFailure) {
                val error = remoteResult.exceptionOrNull()
                if (error != null && !isUnavailable(error)) {
                    return Result.failure(error)
                }
            }
        }

        val updated = target.copy(
            isVolunteering = false,
            myVolunteerRole = null,
            volunteerParticipationId = null,
            volunteersCount = if (target.isVolunteering) (target.volunteersCount - 1).coerceAtLeast(0) else target.volunteersCount
        )
        val saved = all.map { if (it.id == initiativeId) updated else it }
        localStore?.saveInitiatives(saved)
        _initiatives.value = saved
        return Result.success(updated)
    }

    override suspend fun submitFeedback(input: SubmitFeedbackInput): Result<CommunityFeedback> {
        val cleanComment = input.comment.trim()
        if (cleanComment.length < 4) {
            return Result.failure(IllegalArgumentException("Please enter at least 4 characters of feedback."))
        }
        val clampedRating = input.rating.coerceIn(1, 5)

        val apiCategory = when (input.targetType) {
            FeedbackTargetType.ORGANIZATION -> "ORGANIZATION"
            FeedbackTargetType.DONATION_CAMP -> "CAMP"
            FeedbackTargetType.PLATFORM -> "PLATFORM"
        }

        val remoteCreated = apiClient?.let { client ->
            runCatching {
                val body = client.json.encodeToString(
                    CreateFeedbackRequestDto(
                        category = apiCategory,
                        rating = clampedRating,
                        comment = cleanComment
                    )
                )
                val raw = client.post("/api/v1/trust/feedback", body)
                client.json.decodeFromString<FeedbackDto>(raw).toDomain(input.targetName)
            }
        }

        if (remoteCreated != null && remoteCreated.isFailure) {
            val error = remoteCreated.exceptionOrNull()
            if (error != null && !isUnavailable(error)) {
                return Result.failure(error)
            }
        }

        val created = remoteCreated?.getOrNull() ?: CommunityFeedback(
            id = "fb-${UUID.randomUUID()}",
            targetType = input.targetType,
            targetId = input.targetId.ifBlank { "platform" },
            targetName = input.targetName.ifBlank { "RedHope Platform" },
            rating = clampedRating,
            comment = cleanComment,
            submittedAtLabel = "Just now"
        )
        val updatedList = listOf(created) + (localStore?.loadFeedback() ?: _feedbackList.value)
        localStore?.saveFeedback(updatedList)
        _feedbackList.value = updatedList
        return Result.success(created)
    }

    override suspend fun updatePreferences(preferences: EcosystemPreferences): Result<EcosystemPreferences> = runCatching {
        localStore?.savePreferences(preferences)
        _preferences.value = preferences
        preferences
    }

    private fun ExternalSourceDto.toPartner(): EcosystemPartner {
        val mappedCategory = when (providerType.uppercase()) {
            "GOVERNMENT_PORTAL" -> PartnerCategory.GOVT_HEALTH_PORTAL
            "HOSPITAL_SYSTEM" -> PartnerCategory.HOSPITAL
            "BLOOD_BANK_NETWORK" -> PartnerCategory.BLOOD_BANK
            else -> PartnerCategory.NGO
        }
        return EcosystemPartner(
            id = id,
            name = name,
            category = mappedCategory,
            city = region,
            state = region,
            regionCoverage = region,
            verificationTier = if (mappedCategory == PartnerCategory.GOVT_HEALTH_PORTAL) {
                VerificationTier.GOVT_AUTHORISED
            } else {
                VerificationTier.VERIFIED_PARTNER
            },
            isAuthorisedSource = isActive,
            isGovtIntegrated = mappedCategory == PartnerCategory.GOVT_HEALTH_PORTAL,
            isRuralReach = true,
            freshnessMinutesAgo = if (lastSyncedAt != null) 15 else 120,
            contactPhone = "104",
            integrationNotes = endpointUrl ?: "Authorised external availability feed ($syncStatus)."
        )
    }

    private fun FeedbackDto.toDomain(fallbackTargetName: String = "RedHope Platform"): CommunityFeedback {
        val targetType = when (category.uppercase()) {
            "ORGANIZATION" -> FeedbackTargetType.ORGANIZATION
            "CAMP" -> FeedbackTargetType.DONATION_CAMP
            else -> FeedbackTargetType.PLATFORM
        }
        return CommunityFeedback(
            id = id,
            targetType = targetType,
            targetId = referenceId ?: "platform",
            targetName = user?.name ?: fallbackTargetName,
            rating = rating,
            comment = comment,
            submittedAtLabel = "Recent"
        )
    }

    private fun isUnavailable(error: Throwable): Boolean =
        (error is ApiException && error.statusCode in setOf(404, 405, 501)) ||
            error is IOException
}
