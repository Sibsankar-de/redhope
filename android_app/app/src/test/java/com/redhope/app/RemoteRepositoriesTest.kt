package com.redhope.app

import com.redhope.app.data.local.TokenStore
import com.redhope.app.data.remote.ApiClient
import com.redhope.app.data.remote.RemoteAuthProfileRepository
import com.redhope.app.data.remote.RemoteBloodRequestRepository
import com.redhope.app.data.remote.RemoteNotificationRepository
import com.redhope.app.data.remote.RemoteOrganizationRepository
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class RemoteRepositoriesTest {

    private class FakeTokenStore(private var token: String? = null) : TokenStore {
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
    fun `login stores token, fetches donor profile, and updates currentUser`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val tokenStore = FakeTokenStore()
        val apiClient = ApiClient(server.url("/").toString(), tokenStore, dispatcher)
        val repo = RemoteAuthProfileRepository(apiClient, tokenStore)

        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "user": {
                    "id": "u1",
                    "email": "user@redhope.org",
                    "name": "Aarav",
                    "phone": "+91 98765 43210",
                    "city": "Bengaluru",
                    "state": "Karnataka",
                    "address": "MG Road"
                  },
                  "accessToken": "jwt-token-123"
                }
                """.trimIndent()
            )
        )
        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "id": "d1",
                  "bloodGroup": "O_POS",
                  "isAvailable": true,
                  "lastDonationDate": "2026-08-01T00:00:00.000Z",
                  "medicalNotes": "Eligible"
                }
                """.trimIndent()
            )
        )

        val result = repo.login("user@redhope.org", "password123")
        assertTrue(result.isSuccess)
        assertEquals("jwt-token-123", tokenStore.getToken())
        assertEquals(BloodGroup.O_POSITIVE, repo.currentUser.value?.bloodGroup)

        val loginReq = server.takeRequest()
        assertEquals("/api/v1/auth/login", loginReq.path)
        val donorReq = server.takeRequest()
        assertEquals("/api/v1/donors/me", donorReq.path)
        assertEquals("Bearer jwt-token-123", donorReq.getHeader("Authorization"))

        repo.logout()
        assertNull(tokenStore.getToken())
        assertNull(repo.currentUser.value)
    }

    @Test
    fun `organization repository calls blood search and organization detail endpoints`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val apiClient = ApiClient(server.url("/").toString(), FakeTokenStore(), dispatcher)
        val repo = RemoteOrganizationRepository(apiClient)

        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "items": [
                    {
                      "inventoryId": "inv-1",
                      "bloodGroup": "O_NEG",
                      "unitsAvailable": 4,
                      "status": "LOW",
                      "updatedAt": "2026-12-01T10:00:00.000Z",
                      "distanceKm": 2.4,
                      "organization": {
                        "id": "org-1",
                        "name": "Central Blood Bank",
                        "type": "BLOOD_BANK",
                        "phone": "+91 80 1234 5678",
                        "email": "desk@cbb.org",
                        "address": "42 Residency Rd",
                        "city": "Bengaluru",
                        "state": "Karnataka"
                      }
                    }
                  ],
                  "total": 1,
                  "page": 1,
                  "limit": 50
                }
                """.trimIndent()
            )
        )

        val results = repo.searchOrganizations(BloodGroup.O_NEGATIVE, "Bengaluru")
        assertEquals(1, results.size)
        assertEquals("org-1", results.first().id)
        assertEquals(4, results.first().availabilityFor(BloodGroup.O_NEGATIVE)?.unitsAvailable)

        val req = server.takeRequest()
        assertTrue(req.path!!.startsWith("/api/v1/blood/search?"))
        assertTrue(req.path!!.contains("bloodGroup=O_NEG"))
        assertTrue(req.path!!.contains("city=Bengaluru"))
    }

    @Test
    fun `blood request and notification repositories sync with backend endpoints`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val apiClient = ApiClient(server.url("/").toString(), FakeTokenStore("tok"), dispatcher)
        val reqRepo = RemoteBloodRequestRepository(apiClient)
        val notifRepo = RemoteNotificationRepository(apiClient)

        server.enqueue(
            MockResponse().setResponseCode(201).setBody(
                """
                {
                  "id": "req-1",
                  "patientName": "Meera",
                  "bloodGroup": "A_POS",
                  "unitsRequired": 2,
                  "urgency": "CRITICAL",
                  "status": "OPEN",
                  "hospitalName": "St. Martha",
                  "address": "5 Nrupathunga Rd",
                  "city": "Bengaluru",
                  "state": "Karnataka",
                  "contactPhone": "+91 98450 11223",
                  "createdAt": "2026-12-01T12:00:00.000Z",
                  "responses": []
                }
                """.trimIndent()
            )
        )
        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "id": "req-1",
                  "patientName": "Meera",
                  "bloodGroup": "A_POS",
                  "unitsRequired": 2,
                  "urgency": "CRITICAL",
                  "status": "CANCELLED",
                  "hospitalName": "St. Martha",
                  "address": "5 Nrupathunga Rd",
                  "city": "Bengaluru",
                  "state": "Karnataka",
                  "contactPhone": "+91 98450 11223",
                  "createdAt": "2026-12-01T12:00:00.000Z",
                  "responses": []
                }
                """.trimIndent()
            )
        )

        val created = reqRepo.createRequest(
            CreateBloodRequestInput(
                patientName = "Meera",
                bloodGroup = BloodGroup.A_POSITIVE,
                unitsNeeded = 2,
                hospitalName = "St. Martha",
                address = "5 Nrupathunga Rd",
                city = "Bengaluru",
                state = "Karnataka",
                contactPhone = "+91 98450 11223",
                urgency = RequestUrgency.CRITICAL,
                notes = ""
            )
        ).getOrThrow()
        assertEquals(RequestStatus.OPEN, created.status)

        val cancelled = reqRepo.cancelRequest("req-1").getOrThrow()
        assertEquals(RequestStatus.CANCELLED, cancelled.status)

        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "items": [
                    {
                      "id": "n1",
                      "type": "REQUEST_RESPONSE",
                      "title": "Response Received",
                      "message": "Central Blood Bank accepted your request.",
                      "referenceId": "req-1",
                      "isRead": false,
                      "createdAt": "2026-12-01T12:05:00.000Z"
                    }
                  ],
                  "total": 1,
                  "unreadCount": 1
                }
                """.trimIndent()
            )
        )
        server.enqueue(MockResponse().setResponseCode(200).setBody("""{"updatedCount":1}"""))

        assertTrue(notifRepo.refreshNotifications().isSuccess)
        assertEquals(1, notifRepo.notifications.value.size)
        notifRepo.markAllAsRead()
        assertTrue(notifRepo.notifications.value.all { it.isRead })
        assertNotNull(server.takeRequest())
    }
}
