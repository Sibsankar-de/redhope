package com.redhope.app

import com.redhope.app.data.local.TokenStore
import com.redhope.app.data.remote.ApiClient
import com.redhope.app.data.remote.RemoteBloodRequestRepository
import com.redhope.app.data.remote.RemoteEcosystemRepository
import com.redhope.app.domain.model.FeedbackTargetType
import com.redhope.app.domain.model.PartnerCategory
import com.redhope.app.domain.model.RequestFlagReason
import com.redhope.app.domain.model.SubmitFeedbackInput
import com.redhope.app.domain.model.VolunteerRole
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class Phase4RemoteRepositoriesTest {

    private class FakeTokenStore(private var token: String? = "jwt-test") : TokenStore {
        override fun getToken(): String? = token
        override fun saveToken(token: String?) {
            this.token = token
        }
    }

    private lateinit var server: MockWebServer

    @Before
    fun setUp() {
        server = MockWebServer()
        server.start()
    }

    @After
    fun tearDown() {
        server.shutdown()
    }

    @Test
    fun `remoteEcosystemRepository syncs sources outreach feedback volunteer and submitFeedback`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val apiClient = ApiClient(server.url("/").toString(), FakeTokenStore(), dispatcher)
        val repo = RemoteEcosystemRepository(localStore = null, apiClient = apiClient)

        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                [
                  {
                    "id": "src-1",
                    "name": "e-RaktKosh Portal",
                    "providerType": "GOVERNMENT_PORTAL",
                    "region": "Maharashtra",
                    "endpointUrl": "https://eraktkosh.gov.in",
                    "isActive": true,
                    "lastSyncedAt": "2026-12-02T10:00:00.000Z",
                    "syncStatus": "SYNCED"
                  }
                ]
                """.trimIndent()
            )
        )
        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "camps": [],
                  "campaigns": [
                    {
                      "id": "cmp-rural-1",
                      "title": "Baramati Rural Drive",
                      "city": "Baramati",
                      "state": "Maharashtra",
                      "summary": "Rural outreach drive",
                      "targetUnits": 80,
                      "organization": { "id": "org-1", "name": "Sahyadri NGO", "city": "Baramati" }
                    }
                  ],
                  "organizations": [
                    {
                      "id": "org-1",
                      "name": "Sahyadri NGO",
                      "type": "NGO",
                      "city": "Baramati",
                      "state": "Maharashtra",
                      "phone": "9999999999"
                    }
                  ]
                }
                """.trimIndent()
            )
        )
        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "items": [
                    {
                      "id": "fb-1",
                      "category": "PLATFORM",
                      "rating": 5,
                      "comment": "Very fast response",
                      "user": { "name": "Asha" }
                    }
                  ]
                }
                """.trimIndent()
            )
        )

        val refreshResult = repo.refreshEcosystem()
        assertTrue(refreshResult.isSuccess)
        assertEquals(2, repo.partners.value.size)
        assertEquals(PartnerCategory.GOVT_HEALTH_PORTAL, repo.partners.value.first().category)
        assertEquals(1, repo.initiatives.value.size)
        assertEquals("Baramati Rural Drive", repo.initiatives.value.first().title)
        assertEquals(1, repo.feedbackList.value.size)

        server.enqueue(MockResponse().setResponseCode(201).setBody("""{"id":"vol-1"}"""))
        val volResult = repo.volunteerForInitiative("cmp-rural-1", VolunteerRole.RURAL_OUTREACH)
        assertTrue(volResult.isSuccess)
        assertTrue(volResult.getOrThrow().isVolunteering)

        server.enqueue(
            MockResponse().setResponseCode(201).setBody(
                """
                {
                  "id": "fb-2",
                  "category": "ORGANIZATION",
                  "rating": 4,
                  "comment": "Helpful staff at blood centre"
                }
                """.trimIndent()
            )
        )
        val fbResult = repo.submitFeedback(
            SubmitFeedbackInput(
                targetType = FeedbackTargetType.ORGANIZATION,
                targetId = "org-1",
                targetName = "Sahyadri NGO",
                rating = 4,
                comment = "Helpful staff at blood centre"
            )
        )
        assertTrue(fbResult.isSuccess)
        assertEquals("fb-2", fbResult.getOrThrow().id)

        assertEquals("/api/v1/ecosystem/sources", server.takeRequest().path)
        assertEquals("/api/v1/community/outreach?limit=20", server.takeRequest().path)
        assertEquals("/api/v1/trust/feedback?limit=20", server.takeRequest().path)
        assertEquals("/api/v1/community/volunteers/apply", server.takeRequest().path)
        assertEquals("/api/v1/trust/feedback", server.takeRequest().path)
    }

    @Test
    fun `remoteBloodRequestRepository flagRequest posts to trust reports endpoint`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val apiClient = ApiClient(server.url("/").toString(), FakeTokenStore(), dispatcher)
        val repo = RemoteBloodRequestRepository(apiClient)

        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "items": [
                    {
                      "id": "req-101",
                      "patientName": "Ravi",
                      "bloodGroup": "O_NEG",
                      "unitsRequired": 3,
                      "hospitalName": "City Hospital",
                      "address": "Main Rd",
                      "city": "Pune",
                      "state": "Maharashtra",
                      "contactPhone": "9876543210",
                      "urgency": "CRITICAL",
                      "status": "OPEN",
                      "createdAt": "2026-12-02T09:00:00.000Z"
                    }
                  ],
                  "total": 1,
                  "page": 1,
                  "limit": 50
                }
                """.trimIndent()
            )
        )
        assertTrue(repo.refreshNearbyRequests().isSuccess)

        server.enqueue(MockResponse().setResponseCode(201).setBody("""{"id":"rep-1"}"""))
        val flagResult = repo.flagRequest(
            requestId = "req-101",
            reason = RequestFlagReason.SUSPICIOUS_DETAILS,
            details = "Unverified contact details"
        )
        assertTrue(flagResult.isSuccess)
        assertTrue(flagResult.getOrThrow().isFlaggedByMe)

        assertEquals("/api/v1/requests/nearby?limit=50", server.takeRequest().path)
        val reportReq = server.takeRequest()
        assertEquals("POST", reportReq.method)
        assertEquals("/api/v1/trust/reports", reportReq.path)
        val body = reportReq.body.readUtf8()
        assertTrue(body.contains("BLOOD_REQUEST"))
        assertTrue(body.contains("FAKE_REQUEST"))
    }
}
