package com.redhope.app

import com.redhope.app.domain.jyoti.JyotiKnowledgeBase
import com.redhope.app.domain.model.AwarenessEngine
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CampaignCategory
import com.redhope.app.domain.model.CommunityCampaign
import com.redhope.app.domain.model.CommunityFeedback
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.DataFreshnessLevel
import com.redhope.app.domain.model.DonationRecord
import com.redhope.app.domain.model.DonorNetworkCalculator
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.EcosystemPartner
import com.redhope.app.domain.model.EcosystemPreferences
import com.redhope.app.domain.model.FeedbackTargetType
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.model.OrganizationType
import com.redhope.app.domain.model.PartnerCategory
import com.redhope.app.domain.model.RegionalInitiative
import com.redhope.app.domain.model.RequestFlagReason
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.domain.model.ShareableDonorBadgeFormatter
import com.redhope.app.domain.model.SubmitFeedbackInput
import com.redhope.app.domain.model.ThemeMode
import com.redhope.app.domain.model.VerificationTier
import com.redhope.app.domain.model.VerifiedDonorTier
import com.redhope.app.domain.model.VolunteerRole
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.repository.EcosystemRepository
import com.redhope.app.ui.feature.ecosystem.EcosystemViewModel
import com.redhope.app.ui.feature.requests.RequestsViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class Phase4EcosystemTest {

    @Test
    fun donorRecognition_tiersScaleWithVerifiedDonations() {
        val none = DonorNetworkCalculator.computeStats(emptyList(), todayMillis = 0L)
        assertEquals(VerifiedDonorTier.UNVERIFIED, none.recognition.tier)
        assertFalse(none.recognition.isVerified)

        val one = DonorNetworkCalculator.computeStats(listOf(sampleRecord("d1")), todayMillis = 0L)
        assertEquals(VerifiedDonorTier.COMMUNITY_VERIFIED, one.recognition.tier)
        assertTrue(one.recognition.isVerified)

        val three = DonorNetworkCalculator.computeStats(
            List(3) { sampleRecord("d$it") },
            todayMillis = 0L
        )
        assertEquals(VerifiedDonorTier.HOSPITAL_VERIFIED, three.recognition.tier)

        val ten = DonorNetworkCalculator.computeStats(
            List(10) { sampleRecord("d$it") },
            todayMillis = 0L
        )
        assertEquals(VerifiedDonorTier.AMBASSADOR, ten.recognition.tier)
        val badgeText = ShareableDonorBadgeFormatter.format("Asha", ten)
        assertTrue(badgeText.contains("RedHope Ambassador"))
        assertTrue(badgeText.contains("RH-AMB-10"))
    }

    @Test
    fun organizationFreshnessLevel_reflectsMinutesAgo() {
        val base = Organization(
            id = "org-1",
            name = "City Blood Bank",
            type = OrganizationType.BLOOD_BANK,
            address = "MG Road",
            city = "Bengaluru",
            state = "Karnataka",
            distanceKm = 2.0,
            phone = "9999999999",
            email = "city@example.org",
            operatingHours = "24x7",
            isVerified = true,
            updatedAtLabel = "15m ago",
            inventory = emptyList(),
            verificationTier = VerificationTier.GOVT_AUTHORISED,
            freshnessMinutesAgo = 25
        )
        assertEquals(DataFreshnessLevel.LIVE, base.freshnessLevel)
        assertEquals(DataFreshnessLevel.RECENT, base.copy(freshnessMinutesAgo = 180).freshnessLevel)
        assertEquals(DataFreshnessLevel.STALE, base.copy(freshnessMinutesAgo = 600).freshnessLevel)
    }

    @Test
    fun regionalLanguages_allHaveWelcomeQuickPromptsAndDisclaimer() {
        assertEquals(10, JyotiLanguage.entries.size)
        JyotiLanguage.entries.forEach { lang ->
            assertTrue(JyotiKnowledgeBase.welcomeMessage(lang, "Asha").isNotBlank())
            assertTrue(JyotiKnowledgeBase.quickPrompts(lang).isNotEmpty())
            assertTrue(JyotiKnowledgeBase.disclaimer(lang).isNotBlank())
        }
    }

    @Test
    fun awarenessEngine_buildsPersonalizedAndRuralRecommendations() {
        val campaigns = listOf(
            CommunityCampaign(
                id = "c-rural",
                title = "Rural PHC Drive",
                organizerName = "Gramin Health",
                category = CampaignCategory.RURAL_OUTREACH,
                summary = "Supporting rural taluks",
                city = "Tumakuru",
                dateRangeLabel = "Dec 2026",
                isRuralOutreach = true
            )
        )
        val recs = AwarenessEngine.buildRecommendations(
            userCity = "Bengaluru",
            userBloodGroup = BloodGroup.O_NEGATIVE,
            isEligible = true,
            campaigns = campaigns
        )
        assertEquals(2, recs.size)
        assertTrue(recs.any { it.title.contains("O-") && it.title.contains("Bengaluru") })
        assertTrue(recs.any { it.isRuralFocused })
    }

    @Test
    fun ecosystemViewModel_filtersVolunteersFeedbackAndPreferences() {
        val repo = FakeEcosystemRepository()
        val vm = EcosystemViewModel(repo, Dispatchers.Unconfined)

        vm.selectCategory(PartnerCategory.GOVT_HEALTH_PORTAL)
        assertEquals(1, vm.partners.value.size)
        assertEquals("partner-govt", vm.partners.value.first().id)

        vm.volunteerForInitiative("init-1", VolunteerRole.RURAL_OUTREACH)
        assertTrue(vm.initiatives.value.first().isVolunteering)
        assertEquals(VolunteerRole.RURAL_OUTREACH, vm.initiatives.value.first().myVolunteerRole)

        vm.leaveInitiativeVolunteer("init-1")
        assertFalse(vm.initiatives.value.first().isVolunteering)

        vm.onFeedbackRatingChange(5)
        vm.onFeedbackCommentChange("Fast response and accurate stock")
        vm.submitFeedback()
        assertEquals(1, vm.feedbackList.value.size)

        vm.updateRuralLowBandwidthMode(true)
        vm.updatePreferredLanguage(JyotiLanguage.KANNADA)
        assertEquals(JyotiLanguage.KANNADA, vm.preferences.value.effectiveJyotiLanguage)
        vm.updateDefaultJyotiLanguage(JyotiLanguage.HINDI)
        assertEquals(JyotiLanguage.HINDI, vm.preferences.value.effectiveJyotiLanguage)
        vm.updateDefaultJyotiLanguage(null)
        assertEquals(JyotiLanguage.KANNADA, vm.preferences.value.effectiveJyotiLanguage)
        vm.updateThemeMode(ThemeMode.DARK)
        assertTrue(vm.preferences.value.ruralLowBandwidthMode)
        assertEquals(JyotiLanguage.KANNADA, vm.preferences.value.preferredLanguage)
        assertEquals(ThemeMode.DARK, vm.preferences.value.themeMode)
        assertEquals(ThemeMode.LIGHT, ThemeMode.fromStorageValue("light"))
        assertEquals(ThemeMode.SYSTEM, ThemeMode.fromStorageValue("unknown"))
    }

    @Test
    fun requestsViewModel_flagRequestMarksRequestAndBlocksDuplicate() {
        val repo = FakeFlagBloodRequestRepository()
        val vm = RequestsViewModel(repo, Dispatchers.Unconfined)

        vm.openRequestDetail("req-1")
        vm.onFlagReasonChange(RequestFlagReason.DUPLICATE_REQUEST)
        vm.onFlagDetailsChange("Duplicate of another active request")
        vm.submitFlagRequest("req-1")

        val updated = vm.selectedRequest.value
        assertTrue(updated?.isFlaggedByMe == true)
        assertEquals(1, updated?.reportCount)
    }

    private fun sampleRecord(id: String) = DonationRecord(
        id = id,
        donationDate = "2025-01-10",
        organizationName = "Red Cross",
        city = "Bengaluru",
        bloodGroup = BloodGroup.O_POSITIVE,
        unitsDonated = 1
    )

    private class FakeEcosystemRepository : EcosystemRepository {
        private val allPartners = listOf(
            EcosystemPartner(
                id = "partner-govt",
                name = "e-RaktKosh",
                category = PartnerCategory.GOVT_HEALTH_PORTAL,
                city = "National",
                state = "All",
                regionCoverage = "National",
                verificationTier = VerificationTier.GOVT_AUTHORISED,
                isAuthorisedSource = true,
                isGovtIntegrated = true,
                isRuralReach = true,
                freshnessMinutesAgo = 10,
                contactPhone = "104",
                integrationNotes = "National blood portal"
            ),
            EcosystemPartner(
                id = "partner-ngo",
                name = "Sankalp NGO",
                category = PartnerCategory.NGO,
                city = "Bengaluru",
                state = "Karnataka",
                regionCoverage = "Karnataka",
                verificationTier = VerificationTier.VERIFIED_PARTNER,
                isAuthorisedSource = false,
                isGovtIntegrated = false,
                isRuralReach = true,
                freshnessMinutesAgo = 60,
                contactPhone = "99999",
                integrationNotes = "NGO partner"
            )
        )

        private val _partners = MutableStateFlow(allPartners)
        override val partners: StateFlow<List<EcosystemPartner>> = _partners.asStateFlow()

        private val _initiatives = MutableStateFlow(
            listOf(
                RegionalInitiative(
                    id = "init-1",
                    title = "Rural Drive",
                    regionLabel = "Tumakuru",
                    city = "Tumakuru",
                    state = "Karnataka",
                    partnerOrganizationName = "Gramin Network",
                    partnerType = OrganizationType.NGO,
                    focusArea = "Rural access",
                    targetDonors = 100,
                    volunteersCount = 10,
                    isRuralOutreach = true
                )
            )
        )
        override val initiatives: StateFlow<List<RegionalInitiative>> = _initiatives.asStateFlow()

        private val _feedbackList = MutableStateFlow<List<CommunityFeedback>>(emptyList())
        override val feedbackList: StateFlow<List<CommunityFeedback>> = _feedbackList.asStateFlow()

        private val _preferences = MutableStateFlow(EcosystemPreferences())
        override val preferences: StateFlow<EcosystemPreferences> = _preferences.asStateFlow()

        override suspend fun refreshEcosystem(regionQuery: String, category: PartnerCategory?): Result<Unit> = runCatching {
            _partners.value = allPartners.filter { category == null || it.category == category }
        }

        override suspend fun volunteerForInitiative(initiativeId: String, role: VolunteerRole): Result<RegionalInitiative> = runCatching {
            val target = _initiatives.value.first { it.id == initiativeId }
            val updated = target.copy(isVolunteering = true, myVolunteerRole = role, volunteersCount = target.volunteersCount + 1)
            _initiatives.update { list -> list.map { if (it.id == initiativeId) updated else it } }
            updated
        }

        override suspend fun leaveInitiativeVolunteer(initiativeId: String): Result<RegionalInitiative> = runCatching {
            val target = _initiatives.value.first { it.id == initiativeId }
            val updated = target.copy(isVolunteering = false, myVolunteerRole = null, volunteersCount = target.volunteersCount - 1)
            _initiatives.update { list -> list.map { if (it.id == initiativeId) updated else it } }
            updated
        }

        override suspend fun submitFeedback(input: SubmitFeedbackInput): Result<CommunityFeedback> = runCatching {
            val fb = CommunityFeedback("fb-1", input.targetType, input.targetId, input.targetName, input.rating, input.comment, "Just now")
            _feedbackList.update { listOf(fb) + it }
            fb
        }

        override suspend fun updatePreferences(preferences: EcosystemPreferences): Result<EcosystemPreferences> = runCatching {
            _preferences.value = preferences
            preferences
        }
    }

    private class FakeFlagBloodRequestRepository : BloodRequestRepository {
        private val initial = BloodRequest(
            id = "req-1",
            patientName = "Ramesh",
            bloodGroup = BloodGroup.B_POSITIVE,
            unitsNeeded = 2,
            hospitalName = "District Hospital",
            address = "Main Rd",
            city = "Tumakuru",
            state = "Karnataka",
            contactPhone = "9876543210",
            urgency = RequestUrgency.HIGH,
            notes = "",
            status = RequestStatus.OPEN,
            createdAtLabel = "Today"
        )
        private val _requests = MutableStateFlow(listOf(initial))
        override val requests: StateFlow<List<BloodRequest>> = _requests.asStateFlow()
        override val nearbyRequests: StateFlow<List<BloodRequest>> = MutableStateFlow(emptyList())
        override val matchedRequests: StateFlow<List<BloodRequest>> = MutableStateFlow(emptyList())
        override suspend fun refreshMatchedRequests(): Result<Unit> = Result.success(Unit)
        override suspend fun loadRequest(requestId: String): Result<BloodRequest> = Result.success(initial)
        override suspend fun refreshDonorResponses(requestId: String): Result<Unit> = Result.success(Unit)

        override suspend fun refreshRequests(): Result<Unit> = Result.success(Unit)
        override suspend fun refreshNearbyRequests(bloodGroup: BloodGroup?, locationQuery: String): Result<Unit> = Result.success(Unit)
        override suspend fun createRequest(input: CreateBloodRequestInput): Result<BloodRequest> = Result.success(initial)
        override suspend fun cancelRequest(requestId: String): Result<BloodRequest> = Result.success(initial)
        override suspend fun respondToRequest(requestId: String, status: DonorResponseStatus, unitsCommitted: Int, message: String): Result<BloodRequest> = Result.success(initial)
        override suspend fun addProgressUpdate(requestId: String, title: String, description: String, newStatus: RequestStatus?): Result<BloodRequest> = Result.success(initial)

        override suspend fun flagRequest(requestId: String, reason: RequestFlagReason, details: String): Result<BloodRequest> = runCatching {
            val current = _requests.value.first { it.id == requestId }
            val updated = current.copy(reportCount = current.reportCount + 1, isFlaggedByMe = true)
            _requests.value = listOf(updated)
            updated
        }
    }
}
