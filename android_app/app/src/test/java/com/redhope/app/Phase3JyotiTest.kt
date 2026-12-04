package com.redhope.app

import com.redhope.app.data.local.TokenStore
import com.redhope.app.data.remote.ApiClient
import com.redhope.app.data.remote.RemoteJyotiRepository
import com.redhope.app.domain.jyoti.JyotiAssistantEngine
import com.redhope.app.domain.jyoti.JyotiNlpParser
import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.AvailabilityLevel
import com.redhope.app.domain.model.BloodAvailability
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CommunityCampaign
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.DonationCamp
import com.redhope.app.domain.model.DonationRecord
import com.redhope.app.domain.model.DonorEligibilityStatus
import com.redhope.app.domain.model.DonorRegistration
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.DonorStats
import com.redhope.app.domain.model.JyotiActionStatus
import com.redhope.app.domain.model.JyotiAgentAction
import com.redhope.app.domain.model.JyotiIntent
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.JyotiNavigationTarget
import com.redhope.app.domain.model.JyotiUserContext
import com.redhope.app.domain.model.LogDonationInput
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.NotificationPreferences
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.model.OrganizationType
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.domain.model.UserProfile
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.repository.CommunityRepository
import com.redhope.app.domain.repository.DonorNetworkRepository
import com.redhope.app.domain.repository.NotificationRepository
import com.redhope.app.domain.repository.OrganizationRepository
import com.redhope.app.domain.repository.ProfileRepository
import com.redhope.app.ui.feature.jyoti.JyotiViewModel
import com.redhope.app.ui.feature.requests.RequestsViewModel
import com.redhope.app.ui.feature.search.SearchViewModel
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class Phase3JyotiTest {

    @Test
    fun `nlp parser extracts blood group city and urgency from natural language search`() {
        val parsed = JyotiNlpParser.parseSearchQuery("Urgent need O- blood in Bengaluru")
        assertEquals(BloodGroup.O_NEGATIVE, parsed.bloodGroup)
        assertEquals("Bengaluru", parsed.locationQuery)
        assertEquals(RequestUrgency.HIGH, parsed.urgency)
        assertTrue(parsed.interpretationSummary.contains("O-"))
        assertTrue(parsed.interpretationSummary.contains("Bengaluru"))
    }

    @Test
    fun `nlp parser extracts structured emergency request details`() {
        val extracted = JyotiNlpParser.extractBloodRequest(
            "Critical 3 units AB+ needed for Priya Sharma at Apollo Hospital Chennai 9876543210"
        )
        assertEquals(BloodGroup.AB_POSITIVE, extracted.bloodGroup)
        assertEquals(3, extracted.unitsNeeded)
        assertEquals(RequestUrgency.CRITICAL, extracted.urgency)
        assertEquals("Priya Sharma", extracted.patientName)
        assertTrue(extracted.hospitalName.contains("Apollo Hospital", ignoreCase = true))
        assertEquals("Chennai", extracted.city)
        assertEquals("9876543210", extracted.contactPhone)
    }

    @Test
    fun `nlp parser detects multilingual intents`() {
        assertEquals(JyotiIntent.CAMP_DISCOVERY, JyotiNlpParser.detectIntent("नज़दीकी रक्तदान शिविर"))
        assertEquals(JyotiIntent.ELIGIBILITY_CHECK, JyotiNlpParser.detectIntent("আমি কি রক্তদান করতে পারি?"))
        assertEquals(JyotiIntent.BLOOD_COMPATIBILITY, JyotiNlpParser.detectIntent("Which blood group is universal donor?"))
    }

    @Test
    fun `assistant engine grounds blood search in matching organizations`() {
        val orgs = listOf(
            sampleOrganization(id = "o1", name = "Bengaluru Red Cross", city = "Bengaluru", bloodGroup = BloodGroup.O_NEGATIVE, units = 4),
            sampleOrganization(id = "o2", name = "Mumbai Care Bank", city = "Mumbai", bloodGroup = BloodGroup.A_POSITIVE, units = 5)
        )
        val reply = JyotiAssistantEngine.generateReply(
            query = "Find O- blood in Bengaluru",
            language = JyotiLanguage.ENGLISH,
            userContext = JyotiUserContext(userName = "Asha", userCity = "Bengaluru"),
            organizations = orgs,
            camps = emptyList()
        )
        assertEquals(JyotiIntent.BLOOD_SEARCH, reply.intent)
        assertEquals(1, reply.matchedOrganizations.size)
        assertEquals("Bengaluru Red Cross", reply.matchedOrganizations.first().name)
        assertTrue(reply.actions.any { it.target is JyotiNavigationTarget.Search })
    }

    @Test
    fun `assistant engine recommends camps prioritizing user city and blood group`() {
        val camps = listOf(
            DonationCamp(
                id = "c1",
                title = "Pune Youth Drive",
                organizerName = "RedHope Pune",
                address = "MG Road",
                city = "Pune",
                state = "MH",
                dateLabel = "2026-12-10",
                timeWindow = "9AM - 2PM",
                targetBloodGroups = listOf(BloodGroup.A_POSITIVE),
                registeredCount = 10,
                capacity = 50
            ),
            DonationCamp(
                id = "c2",
                title = "Bengaluru Community Camp",
                organizerName = "RedHope Bengaluru",
                address = "Indiranagar",
                city = "Bengaluru",
                state = "KA",
                dateLabel = "2026-12-12",
                timeWindow = "10AM - 4PM",
                targetBloodGroups = listOf(BloodGroup.O_NEGATIVE),
                registeredCount = 5,
                capacity = 40
            )
        )
        val recommendations = JyotiAssistantEngine.recommendCamps(
            camps = camps,
            userContext = JyotiUserContext(userCity = "Bengaluru", userBloodGroup = BloodGroup.O_NEGATIVE)
        )
        assertEquals(2, recommendations.size)
        assertEquals("c2", recommendations.first().camp.id)
        assertTrue(recommendations.first().reason.contains("Bengaluru"))
    }

    @Test
    fun `remote jyoti repository returns error instead of fallback on 404`() = runTest {
        val server = MockWebServer()
        server.enqueue(MockResponse().setResponseCode(404).setBody("""{"message":"Not Found"}"""))
        server.start()
        try {
            val apiClient = ApiClient(server.url("/").toString().trimEnd('/'), InMemoryTokenStore())
            val repo = RemoteJyotiRepository(
                apiClient = apiClient,
                organizationRepository = FakeOrgRepo(
                    listOf(sampleOrganization("o1", "City Blood Bank", "Delhi", BloodGroup.B_POSITIVE, 3))
                ),
                communityRepository = FakeCommunityRepo()
            )
            repo.setLanguage(JyotiLanguage.HINDI)
            val result = repo.sendMessage(
                text = "Delhi में B+ रक्त खोजें",
                userContext = JyotiUserContext(userName = "Rohan", userCity = "Delhi")
            )
            assertTrue(result.isFailure)
            assertEquals("Something went wrong.", result.exceptionOrNull()?.message)
        } finally {
            server.shutdown()
        }
    }

    @Test
    fun `remote jyoti repository streams actions and reply text and preserves conversationId`() = runTest {
        fun sse(vararg events: Pair<String, String>) = events.joinToString("") { (name, data) ->
            "event: $name\ndata: $data\n\n"
        }
        val server = MockWebServer()
        server.enqueue(
            MockResponse()
                .setHeader("Content-Type", "text/event-stream")
                .setBody(
                    sse(
                        "room" to """{"conversationId":"conv-123","title":"Find O-"}""",
                        "action" to """{"id":"c1","label":"Finding O- blood banks in Bengaluru","status":"running"}""",
                        "action" to """{"id":"c1","label":"Finding O- blood banks in Bengaluru","status":"done"}""",
                        "delta" to """{"text":"Found 2 blood banks "}""",
                        "delta" to """{"text":"in Bengaluru with O- stock."}""",
                        "done" to """{"conversationId":"conv-123","messageId":"msg-1","intent":"BLOOD_SEARCH",""" +
                            """"navigationTarget":"search","suggestions":[],"awaitingConfirmation":false,""" +
                            """"disclaimer":"Jyoti is an assistant."}"""
                    )
                )
        )
        server.enqueue(
            MockResponse()
                .setHeader("Content-Type", "text/event-stream")
                .setBody(
                    sse(
                        "room" to """{"conversationId":"conv-123","title":"Find O-"}""",
                        "delta" to """{"text":"Showing nearby camps in Bengaluru."}""",
                        "done" to """{"conversationId":"conv-123","messageId":"msg-2","intent":"CAMP_DISCOVERY",""" +
                            """"navigationTarget":"community"}"""
                    )
                )
        )
        server.start()
        try {
            val tokenStore = InMemoryTokenStore().apply { saveToken("jwt-token") }
            val apiClient = ApiClient(server.url("/").toString().trimEnd('/'), tokenStore)
            val repo = RemoteJyotiRepository(
                apiClient = apiClient,
                organizationRepository = FakeOrgRepo(emptyList()),
                communityRepository = FakeCommunityRepo()
            )

            val first = repo.sendMessage(
                text = "Find O- blood in Bengaluru",
                userContext = JyotiUserContext(userName = "Asha", userCity = "Bengaluru")
            )
            assertTrue(first.isSuccess)
            val firstMsg = first.getOrThrow()
            assertEquals("msg-1", firstMsg.id)
            assertEquals("Found 2 blood banks in Bengaluru with O- stock.", firstMsg.text)
            assertEquals(JyotiIntent.BLOOD_SEARCH, firstMsg.intent)
            assertEquals(
                listOf(JyotiAgentAction("c1", "Finding O- blood banks in Bengaluru", JyotiActionStatus.DONE)),
                firstMsg.agentActions
            )
            assertTrue(!firstMsg.isStreaming)
            assertTrue((firstMsg.actionsDurationMillis ?: -1) >= 0)
            assertTrue(firstMsg.isDisclaimerVisible)
            assertTrue(firstMsg.actions.any { it.target is JyotiNavigationTarget.Search })
            assertEquals(listOf("msg-1"), repo.messages.value.filter { !it.isFromUser }.map { it.id })

            val req1 = server.takeRequest()
            assertEquals("/api/v1/ai/chat/stream", req1.path)
            assertEquals("text/event-stream", req1.getHeader("Accept"))
            assertTrue(req1.body.readUtf8().contains(""""city":"Bengaluru""""))

            val second = repo.sendMessage(
                text = "Show camps",
                userContext = JyotiUserContext(userName = "Asha", userCity = "Bengaluru")
            )
            assertTrue(second.isSuccess)
            assertEquals(JyotiIntent.CAMP_DISCOVERY, second.getOrThrow().intent)

            val req2 = server.takeRequest()
            assertEquals("/api/v1/ai/chat/stream", req2.path)
            assertTrue(req2.body.readUtf8().contains(""""conversationId":"conv-123""""))
        } finally {
            server.shutdown()
        }
    }

    @Test
    fun `remote jyoti repository drops the partial reply when the stream reports an error`() = runTest {
        val server = MockWebServer()
        server.enqueue(
            MockResponse()
                .setHeader("Content-Type", "text/event-stream")
                .setBody(
                    "event: action\ndata: {\"id\":\"c1\",\"label\":\"Checking your profile\",\"status\":\"running\"}\n\n" +
                        "event: error\ndata: {\"message\":\"Something went wrong. Try again.\"}\n\n"
                )
        )
        server.start()
        try {
            val repo = RemoteJyotiRepository(
                apiClient = ApiClient(server.url("/").toString().trimEnd('/'), InMemoryTokenStore()),
                organizationRepository = FakeOrgRepo(emptyList()),
                communityRepository = FakeCommunityRepo()
            )

            val result = repo.sendMessage("Am I eligible?", JyotiUserContext(userName = "Asha"))

            assertTrue(result.isFailure)
            assertTrue(repo.messages.value.all { it.isFromUser })
        } finally {
            server.shutdown()
        }
    }

    @Test
    fun `remote jyoti repository surfaces 401 unauthorized error`() = runTest {
        val server = MockWebServer()
        server.enqueue(MockResponse().setResponseCode(401).setBody("""{"message":"Unauthorized"}"""))
        server.start()
        try {
            val apiClient = ApiClient(server.url("/").toString().trimEnd('/'), InMemoryTokenStore())
            val repo = RemoteJyotiRepository(
                apiClient = apiClient,
                organizationRepository = FakeOrgRepo(emptyList()),
                communityRepository = FakeCommunityRepo()
            )
            val result = repo.sendMessage(
                text = "Hello Jyoti",
                userContext = JyotiUserContext(userName = "Asha")
            )
            assertTrue(result.isFailure)
        } finally {
            server.shutdown()
        }
    }

    @Test
    fun `search viewmodel applies natural language search query`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val vm = SearchViewModel(
            organizationRepository = FakeOrgRepo(
                listOf(sampleOrganization("o1", "Koramangala Bank", "Bengaluru", BloodGroup.O_NEGATIVE, 2))
            ),
            dispatcher = dispatcher
        )
        vm.onNaturalLanguageQueryChange("Need O- blood in Bengaluru")
        vm.applyNaturalLanguageSearch()

        assertEquals(BloodGroup.O_NEGATIVE, vm.uiState.value.selectedBloodGroup)
        assertEquals("Bengaluru", vm.uiState.value.locationQuery)
        assertNotNull(vm.uiState.value.naturalLanguageInterpretation)
        assertEquals(1, vm.uiState.value.organizations.size)
    }

    @Test
    fun `requests viewmodel extracts quick fill details into form state`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val vm = RequestsViewModel(
            bloodRequestRepository = FakeBloodRequestRepo(),
            dispatcher = dispatcher
        )
        vm.onQuickFillPromptChange("Urgent 2 units A- for Vikram at Manipal Hospital Bengaluru 9876501234")
        vm.extractQuickFillWithJyoti()

        val form = vm.formState.value
        assertEquals(BloodGroup.A_NEGATIVE, form.bloodGroup)
        assertEquals("2", form.unitsText)
        assertEquals("Vikram", form.patientName)
        assertEquals("Bengaluru", form.city)
        assertEquals("9876501234", form.contactPhone)
        assertNotNull(form.quickFillSummary)
    }

    @Test
    fun `jyoti viewmodel seeds welcome and handles language switch and prompt`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val jyotiRepo = FakeJyotiRepo()
        val vm = JyotiViewModel(
            jyotiRepository = jyotiRepo,
            profileRepository = FakeProfileRepo(),
            donorNetworkRepository = FakeDonorNetworkRepo(),
            communityRepository = FakeCommunityRepo(),
            bloodRequestRepository = FakeBloodRequestRepo(),
            notificationRepository = FakeNotificationRepo(),
            dispatcher = dispatcher
        )

        assertTrue(vm.uiState.value.messages.isNotEmpty())
        vm.onLanguageSelected(JyotiLanguage.BENGALI)
        assertEquals(JyotiLanguage.BENGALI, vm.uiState.value.language)
        vm.sendQuickPrompt("Am I eligible to donate?")
        assertTrue(vm.uiState.value.messages.size >= 3)
    }

    private fun sampleOrganization(
        id: String,
        name: String,
        city: String,
        bloodGroup: BloodGroup,
        units: Int
    ) = Organization(
        id = id,
        name = name,
        type = OrganizationType.BLOOD_BANK,
        address = "Main Road",
        city = city,
        state = "KA",
        distanceKm = 2.5,
        phone = "9876543210",
        email = "contact@org.test",
        operatingHours = "24x7",
        isVerified = true,
        updatedAtLabel = "Today",
        inventory = listOf(BloodAvailability(bloodGroup, units, AvailabilityLevel.AVAILABLE))
    )

    private class InMemoryTokenStore : TokenStore {
        private var token: String? = null
        override fun getToken(): String? = token
        override fun saveToken(token: String?) { this.token = token }
    }

    private class FakeOrgRepo(private val items: List<Organization>) : OrganizationRepository {
        override suspend fun searchOrganizations(
            bloodGroup: BloodGroup?,
            locationQuery: String,
            latitude: Double?,
            longitude: Double?,
            radiusKm: Double?
        ): List<Organization> =
            items.filter { org ->
                val locOk = locationQuery.isBlank() || org.city.contains(locationQuery, ignoreCase = true)
                val grpOk = bloodGroup == null || (org.availabilityFor(bloodGroup)?.unitsAvailable ?: 0) > 0
                locOk && grpOk
            }

        override suspend fun getOrganizationById(id: String): Organization? = items.firstOrNull { it.id == id }
    }

    private class FakeCommunityRepo : CommunityRepository {
        override val camps: StateFlow<List<DonationCamp>> = MutableStateFlow(emptyList())
        override val campaigns: StateFlow<List<CommunityCampaign>> = MutableStateFlow(emptyList())
        override suspend fun refreshCommunity(locationQuery: String): Result<Unit> = Result.success(Unit)
        override suspend fun registerForCamp(campId: String): Result<DonationCamp> = Result.failure(UnsupportedOperationException())
        override suspend fun cancelCampRegistration(campId: String): Result<DonationCamp> = Result.failure(UnsupportedOperationException())
        override suspend fun toggleCampReminder(campId: String, enabled: Boolean): Result<DonationCamp> = Result.failure(UnsupportedOperationException())
        override suspend fun joinCampaign(campaignId: String): Result<CommunityCampaign> = Result.failure(UnsupportedOperationException())
    }

    private class FakeBloodRequestRepo : BloodRequestRepository {
        override val requests: StateFlow<List<BloodRequest>> = MutableStateFlow(emptyList())
        override val nearbyRequests: StateFlow<List<BloodRequest>> = MutableStateFlow(emptyList())
        override val matchedRequests: StateFlow<List<BloodRequest>> = MutableStateFlow(emptyList())
        override suspend fun refreshMatchedRequests(): Result<Unit> = Result.success(Unit)
        override suspend fun loadRequest(requestId: String): Result<BloodRequest> =
            Result.failure(UnsupportedOperationException())
        override suspend fun refreshDonorResponses(requestId: String): Result<Unit> = Result.success(Unit)
        override suspend fun refreshRequests(): Result<Unit> = Result.success(Unit)
        override suspend fun refreshNearbyRequests(bloodGroup: BloodGroup?, locationQuery: String): Result<Unit> = Result.success(Unit)
        override suspend fun createRequest(input: CreateBloodRequestInput): Result<BloodRequest> = Result.failure(UnsupportedOperationException())
        override suspend fun cancelRequest(requestId: String): Result<BloodRequest> = Result.failure(UnsupportedOperationException())
        override suspend fun respondToRequest(requestId: String, status: DonorResponseStatus, unitsCommitted: Int, message: String): Result<BloodRequest> = Result.failure(UnsupportedOperationException())
        override suspend fun addProgressUpdate(requestId: String, title: String, description: String, newStatus: RequestStatus?): Result<BloodRequest> = Result.failure(UnsupportedOperationException())
        override suspend fun refreshRequestUpdates(requestId: String): Result<Unit> = Result.success(Unit)
    }

    private class FakeProfileRepo : ProfileRepository {
        override val profile: StateFlow<UserProfile?> = MutableStateFlow(
            UserProfile(
                id = "u1",
                fullName = "Asha",
                email = "asha@test.com",
                phone = "9876543210",
                city = "Bengaluru",
                state = "KA",
                address = "",
                donorRegistration = DonorRegistration(true, BloodGroup.O_NEGATIVE, true, "", "")
            )
        )
        override suspend fun updateProfile(
            fullName: String,
            phone: String,
            city: String,
            state: String,
            address: String
        ): Result<UserProfile> = Result.success(profile.value!!)
        override suspend fun registerAsDonor(
            bloodGroup: BloodGroup,
            lastDonationDate: String,
            medicalNotes: String
        ): Result<UserProfile> = Result.success(profile.value!!)
        override suspend fun updateDonorInfo(
            bloodGroup: BloodGroup,
            isAvailable: Boolean,
            lastDonationDate: String,
            medicalNotes: String
        ): Result<UserProfile> = Result.success(profile.value!!)
    }

    private class FakeDonorNetworkRepo : DonorNetworkRepository {
        override val donationHistory: StateFlow<List<DonationRecord>> = MutableStateFlow(emptyList())
        override val donorStats: StateFlow<DonorStats> = MutableStateFlow(
            DonorStats(
                totalDonations = 0,
                totalUnits = 0,
                eligibilityStatus = DonorEligibilityStatus.ELIGIBLE,
                daysUntilEligible = 0,
                nextEligibleDateLabel = "Eligible now",
                milestones = emptyList()
            )
        )
        override suspend fun refreshDonationHistory(): Result<Unit> = Result.success(Unit)
        override suspend fun logDonation(input: LogDonationInput): Result<DonationRecord> = Result.failure(UnsupportedOperationException())
        override fun syncEligibility(lastDonationDate: String) {}
    }

    private class FakeNotificationRepo : NotificationRepository {
        override val notifications: StateFlow<List<AppNotification>> = MutableStateFlow(emptyList())
        override val preferences: StateFlow<NotificationPreferences> = MutableStateFlow(NotificationPreferences())
        override suspend fun refreshNotifications(): Result<Unit> = Result.success(Unit)
        override suspend fun refreshPreferences(): Result<Unit> = Result.success(Unit)
        override suspend fun markAsRead(notificationId: String) {}
        override suspend fun markAllAsRead() {}
        override suspend fun updatePreferences(preferences: NotificationPreferences): Result<NotificationPreferences> = Result.success(preferences)
        override suspend fun recordLocalReminder(title: String, message: String, category: NotificationCategory, relatedRequestId: String?) {}
    }

    private class FakeJyotiRepo : com.redhope.app.domain.repository.JyotiRepository {
        private val _messages = MutableStateFlow<List<com.redhope.app.domain.model.JyotiMessage>>(emptyList())
        override val messages: StateFlow<List<com.redhope.app.domain.model.JyotiMessage>> = _messages
        private val _language = MutableStateFlow(JyotiLanguage.ENGLISH)
        override val language: StateFlow<JyotiLanguage> = _language

        override suspend fun setLanguage(language: JyotiLanguage) {
            _language.value = language
        }

        override suspend fun seedWelcomeIfEmpty(userContext: JyotiUserContext) {
            if (_messages.value.isEmpty()) {
                _messages.value = listOf(
                    com.redhope.app.domain.model.JyotiMessage(
                        id = "welcome",
                        isFromUser = false,
                        text = "Welcome",
                        timestampLabel = "Now"
                    )
                )
            }
        }

        override suspend fun sendMessage(
            text: String,
            userContext: JyotiUserContext
        ): Result<com.redhope.app.domain.model.JyotiMessage> {
            val userMsg = com.redhope.app.domain.model.JyotiMessage(
                id = "u-${_messages.value.size}",
                isFromUser = true,
                text = text,
                timestampLabel = "Now",
                language = _language.value
            )
            val reply = JyotiAssistantEngine.generateReply(
                query = text,
                language = _language.value,
                userContext = userContext,
                organizations = emptyList(),
                camps = emptyList()
            )
            _messages.value = _messages.value + userMsg + reply
            return Result.success(reply)
        }

        override suspend fun clearConversation(userContext: JyotiUserContext) {
            _messages.value = emptyList()
            seedWelcomeIfEmpty(userContext)
        }

        override fun parseNaturalLanguageSearch(query: String) =
            JyotiNlpParser.parseSearchQuery(query)

        override fun extractRequestDetails(text: String, fallbackCity: String, fallbackPhone: String) =
            JyotiNlpParser.extractBloodRequest(text, fallbackCity, fallbackPhone)
    }
}
