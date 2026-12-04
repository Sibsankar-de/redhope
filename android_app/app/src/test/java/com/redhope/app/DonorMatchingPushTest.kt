package com.redhope.app

import com.redhope.app.data.local.TokenStore
import com.redhope.app.data.remote.ApiClient
import com.redhope.app.data.remote.RemoteBloodRequestRepository
import com.redhope.app.data.remote.ServerSentEvent
import com.redhope.app.data.remote.ServerSentEventParser
import com.redhope.app.data.remote.SseNotificationSource
import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.InventoryMatch
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.NotificationPreferences
import com.redhope.app.domain.model.PushNotification
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.ResponderType
import com.redhope.app.domain.push.PushNotificationRelay
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.repository.NotificationPresenter
import com.redhope.app.domain.repository.NotificationRepository
import com.redhope.app.domain.repository.PushNotificationSource
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class DonorMatchingPushTest {

    private class FakeTokenStore : TokenStore {
        override fun getToken(): String = "token-1"
        override fun saveToken(token: String?) = Unit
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
    fun `parser assembles events, joins data lines, and skips comments`() {
        val parser = ServerSentEventParser()
        val lines = listOf(
            ": keep-alive",
            "event: notification",
            "id: n1",
            "data: {\"a\":1,",
            "data: \"b\":2}",
            "",
            "",
            "data:plain"
        )
        val events = lines.mapNotNull(parser::feed) + listOfNotNull(parser.feed(""))
        assertEquals(
            listOf(
                ServerSentEvent("notification", "{\"a\":1,\n\"b\":2}", "n1"),
                ServerSentEvent("message", "plain", "n1")
            ),
            events
        )
    }

    @Test
    fun `sse source sends the bearer token and emits notifications, ignoring heartbeats`() = runTest {
        server.enqueue(
            MockResponse()
                .setHeader("Content-Type", "text/event-stream")
                .setBody(
                    "event: heartbeat\ndata: {}\n\n" +
                        "event: notification\nid: n1\n" +
                        "data: {\"id\":\"n1\",\"type\":\"DONOR_REQUEST_ALERT\",\"title\":\"O+ blood needed nearby\"," +
                        "\"message\":\"2 units\",\"referenceId\":\"req-1\",\"createdAt\":\"2026-12-05T00:00:00Z\"}\n\n"
                )
        )
        val apiClient = ApiClient(server.url("/").toString(), FakeTokenStore(), UnconfinedTestDispatcher(testScheduler))

        val push = SseNotificationSource(apiClient).notifications().first()

        assertEquals(
            PushNotification("n1", "O+ blood needed nearby", "2 units", NotificationCategory.DONOR_REQUEST, "req-1"),
            push
        )
        val recorded = server.takeRequest()
        assertEquals("/api/v1/notifications/stream", recorded.path)
        assertEquals("Bearer token-1", recorded.getHeader("Authorization"))
    }

    @Test
    fun `matched requests carry my response and inventory status`() = runTest {
        server.enqueue(
            MockResponse().setBody(
                """
                {"items":[
                  {"id":"r1","patientName":"Asha","bloodGroup":"O_POS","unitsRequired":2,"urgency":"CRITICAL",
                   "status":"OPEN","inventoryMatch":"UNAVAILABLE","donorResponses":[{"status":"NOTIFIED"}]},
                  {"id":"r2","patientName":"Ravi","bloodGroup":"O_POS","unitsRequired":1,"urgency":"HIGH",
                   "status":"OPEN","inventoryMatch":"PARTIAL","donorResponses":[{"status":"ACCEPTED"}]}
                ],"total":2}
                """.trimIndent()
            )
        )
        val repo = RemoteBloodRequestRepository(
            ApiClient(server.url("/").toString(), FakeTokenStore(), UnconfinedTestDispatcher(testScheduler))
        )

        repo.refreshMatchedRequests().getOrThrow()

        val (alerted, accepted) = repo.matchedRequests.value
        assertNull(alerted.myDonorResponse)
        assertEquals(InventoryMatch.UNAVAILABLE, alerted.inventoryMatch)
        assertEquals(DonorResponseStatus.ACCEPTED, accepted.myDonorResponse)
        assertTrue(server.takeRequest().path!!.startsWith("/api/v1/requests/donor/matched"))
    }

    @Test
    fun `matched requests are empty for users without a donor profile`() = runTest {
        server.enqueue(MockResponse().setResponseCode(404).setBody("{\"message\":\"Donor profile not found\"}"))
        val repo = RemoteBloodRequestRepository(
            ApiClient(server.url("/").toString(), FakeTokenStore(), UnconfinedTestDispatcher(testScheduler))
        )
        assertTrue(repo.refreshMatchedRequests().isSuccess)
        assertTrue(repo.matchedRequests.value.isEmpty())
    }

    @Test
    fun `donor responses replace donor responders on my request, skipping donors who have not answered`() = runTest {
        server.enqueue(
            MockResponse().setBody(
                """{"items":[{"id":"r1","patientName":"Asha","bloodGroup":"O_POS","unitsRequired":2,
                "urgency":"CRITICAL","status":"OPEN","inventoryMatch":"UNAVAILABLE"}],"total":1}"""
            )
        )
        server.enqueue(
            MockResponse().setBody(
                """
                [
                  {"id":"d1","status":"ACCEPTED","message":"On my way","respondedAt":"2026-12-05T10:00:00Z",
                   "donor":{"fullName":"Rohan","bloodGroup":"O_POS","city":"Kolkata","phone":"9876500000"}},
                  {"id":"d2","status":"NOTIFIED","donor":{"fullName":"Mira","bloodGroup":"O_NEG"}}
                ]
                """.trimIndent()
            )
        )
        val repo = RemoteBloodRequestRepository(
            ApiClient(server.url("/").toString(), FakeTokenStore(), UnconfinedTestDispatcher(testScheduler))
        )
        repo.refreshRequests().getOrThrow()

        repo.refreshDonorResponses("r1").getOrThrow()

        val responders = repo.requests.value.single().responders
        assertEquals(1, responders.size)
        assertEquals("Rohan", responders.single().responderName)
        assertEquals(ResponderType.DONOR, responders.single().responderType)
        assertEquals("9876500000", responders.single().contactPhone)
    }

    @Test
    fun `relay shows pushes, refreshes related data, reconnects, and stops on permanent failure`() = runTest {
        val push = PushNotification("n1", "t", "m", NotificationCategory.DONOR_REQUEST, "req-1")
        var connections = 0
        val source = object : PushNotificationSource {
            override fun notifications(): Flow<PushNotification> = flow {
                connections += 1
                when (connections) {
                    1 -> throw java.io.IOException("dropped")
                    2 -> emit(push)
                    else -> throw IllegalStateException("unauthorized")
                }
            }

            override fun isPermanentFailure(error: Throwable) = error is IllegalStateException
        }
        val shown = mutableListOf<PushNotification>()
        val notifications = CountingNotificationRepository()
        val requests = CountingRequestRepository()

        PushNotificationRelay(
            source = source,
            presenter = NotificationPresenter { shown += it },
            notificationRepository = notifications,
            bloodRequestRepository = requests
        ).run()

        assertEquals(3, connections)
        assertEquals(listOf(push), shown)
        assertEquals(1, notifications.refreshes)
        assertEquals(1, requests.matchedRefreshes)
    }

    private class CountingNotificationRepository : NotificationRepository {
        var refreshes = 0
        override val notifications: StateFlow<List<AppNotification>> = MutableStateFlow(emptyList())
        override val preferences: StateFlow<NotificationPreferences> = MutableStateFlow(NotificationPreferences())
        override suspend fun refreshNotifications(): Result<Unit> {
            refreshes += 1
            return Result.success(Unit)
        }
        override suspend fun markAsRead(notificationId: String) = Unit
        override suspend fun markAllAsRead() = Unit
        override suspend fun updatePreferences(preferences: NotificationPreferences) = Result.success(preferences)
        override suspend fun recordLocalReminder(
            title: String,
            message: String,
            category: NotificationCategory,
            relatedRequestId: String?
        ) = Unit
    }

    private class CountingRequestRepository : BloodRequestRepository {
        var matchedRefreshes = 0
        override val requests: StateFlow<List<BloodRequest>> = MutableStateFlow(emptyList())
        override val nearbyRequests: StateFlow<List<BloodRequest>> = MutableStateFlow(emptyList())
        override val matchedRequests: StateFlow<List<BloodRequest>> = MutableStateFlow(emptyList())
        override suspend fun refreshRequests() = Result.success(Unit)
        override suspend fun refreshNearbyRequests(bloodGroup: BloodGroup?, locationQuery: String) = Result.success(Unit)
        override suspend fun refreshMatchedRequests(): Result<Unit> {
            matchedRefreshes += 1
            return Result.success(Unit)
        }
        override suspend fun loadRequest(requestId: String): Result<BloodRequest> = Result.failure(UnsupportedOperationException())
        override suspend fun refreshDonorResponses(requestId: String) = Result.success(Unit)
        override suspend fun createRequest(input: CreateBloodRequestInput): Result<BloodRequest> = Result.failure(UnsupportedOperationException())
        override suspend fun cancelRequest(requestId: String): Result<BloodRequest> = Result.failure(UnsupportedOperationException())
        override suspend fun respondToRequest(
            requestId: String,
            status: DonorResponseStatus,
            unitsCommitted: Int,
            message: String
        ): Result<BloodRequest> = Result.failure(UnsupportedOperationException())
        override suspend fun addProgressUpdate(
            requestId: String,
            title: String,
            description: String,
            newStatus: RequestStatus?
        ): Result<BloodRequest> = Result.failure(UnsupportedOperationException())
    }
}
