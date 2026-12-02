package com.redhope.app

import com.redhope.app.data.local.TokenStore
import com.redhope.app.data.remote.ApiClient
import com.redhope.app.data.remote.RemoteBloodRequestRepository
import com.redhope.app.data.remote.RemoteCommunityRepository
import com.redhope.app.data.remote.RemoteDonorNetworkRepository
import com.redhope.app.data.remote.RemoteNotificationRepository
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.DonorEligibilityStatus
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.NotificationPreferences
import com.redhope.app.domain.model.RequestStatus
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class Phase2RemoteRepositoriesTest {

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
    fun `remoteBloodRequestRepository syncs nearby requests, donor response, updates, and fulfilment`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val apiClient = ApiClient(server.url("/").toString(), FakeTokenStore(), dispatcher)
        val repo = RemoteBloodRequestRepository(apiClient)

        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "items": [
                    {
                      "id": "req-99",
                      "patientName": "Rohan",
                      "bloodGroup": "O_NEG",
                      "unitsRequired": 3,
                      "unitsFulfilled": 1,
                      "urgency": "CRITICAL",
                      "status": "PARTIALLY_FULFILLED",
                      "hospitalName": "St. John",
                      "address": "Koramangala",
                      "city": "Bengaluru",
                      "state": "Karnataka",
                      "contactPhone": "+91 98450 22110",
                      "createdAt": "2026-12-02T10:00:00.000Z",
                      "distanceKm": 2.8,
                      "responses": []
                    }
                  ],
                  "total": 1,
                  "page": 1,
                  "limit": 50
                }
                """.trimIndent()
            )
        )

        val nearbyRes = repo.refreshNearbyRequests(BloodGroup.O_NEGATIVE, "Bengaluru")
        assertTrue(nearbyRes.isSuccess)
        assertEquals(1, repo.nearbyRequests.value.size)
        assertEquals(2.8, repo.nearbyRequests.value.first().distanceKm ?: 0.0, 0.01)
        val nearbyReq = server.takeRequest()
        assertTrue(nearbyReq.path!!.startsWith("/api/v1/requests/nearby?"))
        assertTrue(nearbyReq.path!!.contains("bloodGroup=O_NEG"))

        server.enqueue(MockResponse().setResponseCode(201).setBody("""{"id":"resp-1","status":"ACCEPTED"}"""))
        val respondRes = repo.respondToRequest("req-99", DonorResponseStatus.ACCEPTED, 1, "On the way")
        assertTrue(respondRes.isSuccess)
        assertEquals(DonorResponseStatus.ACCEPTED, repo.nearbyRequests.value.first().myDonorResponse)
        val respondReq = server.takeRequest()
        assertEquals("/api/v1/requests/req-99/donor-respond", respondReq.path)

        server.enqueue(
            MockResponse().setResponseCode(201).setBody(
                """
                {
                  "id": "upd-1",
                  "title": "Completed",
                  "message": "3 units fulfilled",
                  "authorName": "Coordinator",
                  "statusSnapshot": "FULFILLED",
                  "createdAt": "2026-12-02T11:00:00.000Z"
                }
                """.trimIndent()
            )
        )
        server.enqueue(MockResponse().setResponseCode(200).setBody("""{"id":"req-99","status":"FULFILLED"}"""))

        val updRes = repo.addProgressUpdate("req-99", "Completed", "3 units fulfilled", RequestStatus.FULFILLED)
        assertTrue(updRes.isSuccess)
        assertEquals(RequestStatus.FULFILLED, repo.nearbyRequests.value.first().status)
        assertEquals("/api/v1/requests/req-99/updates", server.takeRequest().path)
        assertEquals("/api/v1/requests/req-99/fulfilment", server.takeRequest().path)
    }

    @Test
    fun `remoteDonorNetworkRepository fetches donation history and summary from backend`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val apiClient = ApiClient(server.url("/").toString(), FakeTokenStore(), dispatcher)
        val repo = RemoteDonorNetworkRepository(apiClient)

        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "items": [
                    {
                      "id": "don-1",
                      "bloodGroup": "O_POS",
                      "unitsDonated": 1,
                      "donationDate": "2026-11-15T00:00:00.000Z",
                      "notes": "Smooth donation",
                      "organization": { "id": "org-1", "name": "Central Bank", "city": "Bengaluru", "state": "KA" }
                    }
                  ],
                  "total": 1,
                  "page": 1,
                  "limit": 50
                }
                """.trimIndent()
            )
        )
        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "totalDonations": 1,
                  "totalUnitsDonated": 1,
                  "milestones": [
                    { "id": "ms-1", "tier": "FIRST_DROP", "title": "First Drop", "description": "First donation", "achievedAt": "2026-11-15T00:00:00.000Z" }
                  ],
                  "eligibility": { "isEligible": false, "nextEligibleDate": "2027-02-13T00:00:00.000Z", "daysRemaining": 73 }
                }
                """.trimIndent()
            )
        )

        val res = repo.refreshDonationHistory()
        assertTrue(res.isSuccess)
        assertEquals(1, repo.donationHistory.value.size)
        assertEquals(DonorEligibilityStatus.COOLDOWN, repo.donorStats.value.eligibilityStatus)
        assertEquals(73, repo.donorStats.value.daysUntilEligible)
        assertTrue(repo.donorStats.value.milestones.first { it.id == "FIRST_DROP" }.isUnlocked)
        assertEquals("/api/v1/donations/me?limit=50", server.takeRequest().path)
        assertEquals("/api/v1/donations/me/summary", server.takeRequest().path)
    }

    @Test
    fun `remoteCommunityRepository syncs camps, registrations, campaigns, and join`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val apiClient = ApiClient(server.url("/").toString(), FakeTokenStore(), dispatcher)
        val repo = RemoteCommunityRepository(apiClient)

        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "items": [
                    {
                      "id": "camp-1",
                      "title": "Indiranagar Drive",
                      "description": "Walk-in camp",
                      "venueName": "Community Hall",
                      "address": "100 Ft Rd",
                      "city": "Bengaluru",
                      "state": "Karnataka",
                      "startTime": "2026-12-12T09:00:00.000Z",
                      "endTime": "2026-12-12T16:00:00.000Z",
                      "capacity": 60,
                      "organization": { "id": "org-1", "name": "Central Bank" },
                      "_count": { "registrations": 12 }
                    }
                  ],
                  "total": 1,
                  "page": 1,
                  "limit": 50
                }
                """.trimIndent()
            )
        )
        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """{ "items": [], "total": 0, "page": 1, "limit": 50 }"""
            )
        )
        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "items": [
                    {
                      "id": "cmp-1",
                      "title": "Rare Blood Network",
                      "description": "O- donor circle",
                      "targetBloodGroup": "O_NEG",
                      "city": "Bengaluru",
                      "startDate": "2026-12-01T00:00:00.000Z",
                      "endDate": "2026-12-31T00:00:00.000Z",
                      "organization": { "id": "org-1", "name": "Central Bank", "city": "Bengaluru" },
                      "_count": { "participants": 45 }
                    }
                  ],
                  "total": 1,
                  "page": 1,
                  "limit": 50
                }
                """.trimIndent()
            )
        )

        val refreshRes = repo.refreshCommunity()
        assertTrue(refreshRes.isSuccess)
        assertEquals(1, repo.camps.value.size)
        assertEquals(1, repo.campaigns.value.size)

        server.enqueue(MockResponse().setResponseCode(201).setBody("""{"id":"reg-1","campId":"camp-1","status":"REGISTERED"}"""))
        val regRes = repo.registerForCamp("camp-1")
        assertTrue(regRes.isSuccess)
        assertTrue(repo.camps.value.first().isRegistered)

        server.enqueue(MockResponse().setResponseCode(200).setBody("""{"id":"reg-1","campId":"camp-1","status":"CANCELLED"}"""))
        val cancelRes = repo.cancelCampRegistration("camp-1")
        assertTrue(cancelRes.isSuccess)
        assertFalse(repo.camps.value.first().isRegistered)

        server.enqueue(MockResponse().setResponseCode(201).setBody("""{"id":"part-1"}"""))
        val joinRes = repo.joinCampaign("cmp-1")
        assertTrue(joinRes.isSuccess)
        assertTrue(repo.campaigns.value.first().isJoined)
        assertEquals(46, repo.campaigns.value.first().participantsCount)
    }

    @Test
    fun `remoteNotificationRepository fetches and updates notification preferences`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val apiClient = ApiClient(server.url("/").toString(), FakeTokenStore(), dispatcher)
        val repo = RemoteNotificationRepository(apiClient)

        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "requestAlerts": true,
                  "requestUpdates": false,
                  "campReminders": true,
                  "donationReminders": false,
                  "campaignUpdates": true
                }
                """.trimIndent()
            )
        )

        val getRes = repo.refreshPreferences()
        assertTrue(getRes.isSuccess)
        assertFalse(repo.preferences.value.requestUpdates)
        assertFalse(repo.preferences.value.donationEligibilityReminders)

        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "requestAlerts": true,
                  "requestUpdates": true,
                  "campReminders": false,
                  "donationReminders": true,
                  "campaignUpdates": true
                }
                """.trimIndent()
            )
        )

        val patchRes = repo.updatePreferences(
            NotificationPreferences(
                donorRequestAlerts = true,
                requestUpdates = true,
                campReminders = false,
                donationEligibilityReminders = true,
                campaignUpdates = true
            )
        )
        assertTrue(patchRes.isSuccess)
        assertTrue(repo.preferences.value.requestUpdates)
        assertFalse(repo.preferences.value.campReminders)
        assertEquals("/api/v1/notifications/preferences", server.takeRequest().path)
        assertEquals("/api/v1/notifications/preferences", server.takeRequest().path)
    }
}
