package com.redhope.app

import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CampaignCategory
import com.redhope.app.domain.model.CommunityCampaign
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.DonationCamp
import com.redhope.app.domain.model.DonationRecord
import com.redhope.app.domain.model.DonorEligibilityStatus
import com.redhope.app.domain.model.DonorNetworkCalculator
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.DonorStats
import com.redhope.app.domain.model.LogDonationInput
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.NotificationPreferences
import com.redhope.app.domain.model.RequestProgressUpdate
import com.redhope.app.domain.model.RequestResponder
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.domain.model.ResponderType
import com.redhope.app.domain.model.ShareableRequestFormatter
import com.redhope.app.domain.model.UserProfile
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.repository.CommunityRepository
import com.redhope.app.domain.repository.DonorNetworkRepository
import com.redhope.app.domain.repository.NotificationRepository
import com.redhope.app.domain.repository.ProfileRepository
import com.redhope.app.domain.validation.Validators
import com.redhope.app.ui.feature.community.CommunityViewModel
import com.redhope.app.ui.feature.donor.DonorNetworkViewModel
import com.redhope.app.ui.feature.notifications.NotificationsViewModel
import com.redhope.app.ui.feature.requests.RequestsTab
import com.redhope.app.ui.feature.requests.RequestsViewModel
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class Phase2ViewModelsAndDomainTest {

    private class FakeDonorNetworkRepo : DonorNetworkRepository {
        private val _history = MutableStateFlow<List<DonationRecord>>(emptyList())
        override val donationHistory: StateFlow<List<DonationRecord>> = _history

        private val _stats = MutableStateFlow(DonorNetworkCalculator.computeStats(emptyList()))
        override val donorStats: StateFlow<DonorStats> = _stats

        override suspend fun refreshDonationHistory(): Result<Unit> = Result.success(Unit)

        override suspend fun logDonation(input: LogDonationInput): Result<DonationRecord> {
            val record = DonationRecord(
                id = "don-${_history.value.size + 1}",
                donationDate = input.donationDate,
                organizationName = input.organizationName,
                city = input.city,
                bloodGroup = input.bloodGroup,
                unitsDonated = input.unitsDonated,
                campName = input.campName.ifBlank { null },
                notes = input.notes
            )
            _history.value = listOf(record) + _history.value
            _stats.value = DonorNetworkCalculator.computeStats(_history.value)
            return Result.success(record)
        }

        override fun syncEligibility(lastDonationDate: String) {
            _stats.value = DonorNetworkCalculator.computeStats(_history.value, lastDonationDate)
        }
    }

    private class FakeProfileRepo : ProfileRepository {
        override val profile: StateFlow<UserProfile?> = MutableStateFlow(
            UserProfile("u1", "Aarav", "a@b.com", "9876543210", "Bengaluru", "KA", "MG Rd", null)
        )
        override suspend fun updateProfile(fullName: String, phone: String, city: String, state: String, address: String) =
            Result.success(profile.value!!)
        override suspend fun registerAsDonor(bloodGroup: BloodGroup, lastDonationDate: String, medicalNotes: String) =
            Result.success(profile.value!!)
        override suspend fun updateDonorInfo(bloodGroup: BloodGroup, isAvailable: Boolean, lastDonationDate: String, medicalNotes: String) =
            Result.success(profile.value!!)
    }

    private class FakeCommunityRepo : CommunityRepository {
        private val _camps = MutableStateFlow(
            listOf(
                DonationCamp(
                    id = "camp-1",
                    title = "Indiranagar Blood Drive",
                    organizerName = "Central Blood Bank",
                    address = "100 Ft Rd",
                    city = "Bengaluru",
                    state = "KA",
                    dateLabel = "2026-12-12",
                    timeWindow = "09:00 - 16:00",
                    registeredCount = 10,
                    capacity = 50
                )
            )
        )
        override val camps: StateFlow<List<DonationCamp>> = _camps

        private val _campaigns = MutableStateFlow(
            listOf(
                CommunityCampaign(
                    id = "cmp-1",
                    title = "Rare Group Network",
                    organizerName = "RedHope",
                    category = CampaignCategory.URGENT_DRIVE,
                    summary = "Support O- requests",
                    city = "Bengaluru",
                    dateRangeLabel = "Dec 2026",
                    participantsCount = 20
                )
            )
        )
        override val campaigns: StateFlow<List<CommunityCampaign>> = _campaigns

        override suspend fun refreshCommunity(locationQuery: String): Result<Unit> = Result.success(Unit)

        override suspend fun registerForCamp(campId: String): Result<DonationCamp> {
            val updated = _camps.value.first { it.id == campId }.copy(isRegistered = true, registeredCount = 11)
            _camps.value = _camps.value.map { if (it.id == campId) updated else it }
            return Result.success(updated)
        }

        override suspend fun cancelCampRegistration(campId: String): Result<DonationCamp> {
            val updated = _camps.value.first { it.id == campId }.copy(isRegistered = false, reminderEnabled = false, registeredCount = 10)
            _camps.value = _camps.value.map { if (it.id == campId) updated else it }
            return Result.success(updated)
        }

        override suspend fun toggleCampReminder(campId: String, enabled: Boolean): Result<DonationCamp> {
            val updated = _camps.value.first { it.id == campId }.copy(reminderEnabled = enabled)
            _camps.value = _camps.value.map { if (it.id == campId) updated else it }
            return Result.success(updated)
        }

        override suspend fun joinCampaign(campaignId: String): Result<CommunityCampaign> {
            val cur = _campaigns.value.first { it.id == campaignId }
            val updated = cur.copy(isJoined = !cur.isJoined, participantsCount = if (!cur.isJoined) cur.participantsCount + 1 else cur.participantsCount - 1)
            _campaigns.value = _campaigns.value.map { if (it.id == campaignId) updated else it }
            return Result.success(updated)
        }
    }

    private class FakeNotificationRepo : NotificationRepository {
        private val _notifications = MutableStateFlow<List<AppNotification>>(emptyList())
        override val notifications: StateFlow<List<AppNotification>> = _notifications

        private val _preferences = MutableStateFlow(NotificationPreferences())
        override val preferences: StateFlow<NotificationPreferences> = _preferences

        override suspend fun refreshNotifications(): Result<Unit> = Result.success(Unit)
        override suspend fun markAsRead(notificationId: String) = Unit
        override suspend fun markAllAsRead() = Unit
        override suspend fun updatePreferences(preferences: NotificationPreferences): Result<NotificationPreferences> {
            _preferences.value = preferences
            return Result.success(preferences)
        }
        override suspend fun recordLocalReminder(
            title: String,
            message: String,
            category: NotificationCategory,
            relatedRequestId: String?
        ) {
            _notifications.value = listOf(
                AppNotification("n-${_notifications.value.size + 1}", title, message, category, "Just now", false, relatedRequestId)
            ) + _notifications.value
        }
    }

    private class FakeCoordinationRequestRepo : BloodRequestRepository {
        private val _requests = MutableStateFlow<List<BloodRequest>>(emptyList())
        override val requests: StateFlow<List<BloodRequest>> = _requests

        private val _nearby = MutableStateFlow(
            listOf(
                BloodRequest(
                    id = "near-1",
                    patientName = "Rohan",
                    bloodGroup = BloodGroup.O_NEGATIVE,
                    unitsNeeded = 3,
                    hospitalName = "St. John",
                    address = "Koramangala",
                    city = "Bengaluru",
                    state = "KA",
                    contactPhone = "+91 98450 22110",
                    urgency = RequestUrgency.CRITICAL,
                    notes = "",
                    status = RequestStatus.OPEN,
                    createdAtLabel = "2026-12-02",
                    distanceKm = 3.2
                )
            )
        )
        override val nearbyRequests: StateFlow<List<BloodRequest>> = _nearby
        override val matchedRequests: StateFlow<List<BloodRequest>> = MutableStateFlow(emptyList())
        override suspend fun refreshMatchedRequests(): Result<Unit> = Result.success(Unit)
        override suspend fun loadRequest(requestId: String): Result<BloodRequest> =
            Result.failure(UnsupportedOperationException())
        override suspend fun refreshDonorResponses(requestId: String): Result<Unit> = Result.success(Unit)

        override suspend fun refreshRequests(): Result<Unit> = Result.success(Unit)
        override suspend fun refreshNearbyRequests(bloodGroup: BloodGroup?, locationQuery: String): Result<Unit> = Result.success(Unit)
        override suspend fun createRequest(input: CreateBloodRequestInput) = Result.failure<BloodRequest>(UnsupportedOperationException())
        override suspend fun cancelRequest(requestId: String) = Result.failure<BloodRequest>(UnsupportedOperationException())

        override suspend fun respondToRequest(
            requestId: String,
            status: DonorResponseStatus,
            unitsCommitted: Int,
            message: String
        ): Result<BloodRequest> {
            val target = _nearby.value.first { it.id == requestId }
            val updated = target.copy(
                myDonorResponse = status,
                unitsFulfilled = unitsCommitted,
                status = RequestStatus.PARTIALLY_FULFILLED,
                responders = listOf(
                    RequestResponder("r1", "You", ResponderType.DONOR, status, unitsCommitted, message, target.contactPhone, "Now")
                )
            )
            _nearby.value = _nearby.value.map { if (it.id == requestId) updated else it }
            return Result.success(updated)
        }

        override suspend fun addProgressUpdate(
            requestId: String,
            title: String,
            description: String,
            newStatus: RequestStatus?
        ): Result<BloodRequest> {
            val target = _nearby.value.first { it.id == requestId }
            val updated = target.copy(
                status = newStatus ?: target.status,
                progressUpdates = listOf(
                    RequestProgressUpdate("u1", title, description, "Now", "Coordinator", newStatus ?: target.status)
                ) + target.progressUpdates
            )
            _nearby.value = _nearby.value.map { if (it.id == requestId) updated else it }
            return Result.success(updated)
        }
    }

    @Test
    fun `donorNetworkCalculator computes cooldown and unlocks milestones`() {
        val today = DonorNetworkCalculator.parseDateMillis("2026-12-02")!!
        val recentHistory = listOf(
            DonationRecord("d1", "2026-11-20", "Central Bank", "Bengaluru", BloodGroup.O_POSITIVE, 1)
        )
        val stats = DonorNetworkCalculator.computeStats(recentHistory, todayMillis = today)
        assertEquals(1, stats.totalDonations)
        assertEquals(DonorEligibilityStatus.COOLDOWN, stats.eligibilityStatus)
        assertTrue(stats.daysUntilEligible > 0)
        assertTrue(stats.milestones.first { it.id == "FIRST_DROP" }.isUnlocked)
        assertTrue(!stats.milestones.first { it.id == "LIFESAVER_BRONZE" }.isUnlocked)

        val oldHistory = listOf(
            DonationRecord("d1", "2026-08-01", "Central Bank", "Bengaluru", BloodGroup.O_POSITIVE, 1)
        )
        val eligibleStats = DonorNetworkCalculator.computeStats(oldHistory, todayMillis = today)
        assertEquals(DonorEligibilityStatus.ELIGIBLE, eligibleStats.eligibilityStatus)
        assertEquals(0, eligibleStats.daysUntilEligible)
    }

    @Test
    fun `shareableRequestFormatter formats essential request details`() {
        val req = BloodRequest(
            id = "req-1",
            patientName = "Meera",
            bloodGroup = BloodGroup.A_POSITIVE,
            unitsNeeded = 2,
            hospitalName = "St. Martha",
            address = "5 Rd",
            city = "Bengaluru",
            state = "Karnataka",
            contactPhone = "+91 98450 11223",
            urgency = RequestUrgency.CRITICAL,
            notes = "Urgent",
            status = RequestStatus.OPEN,
            createdAtLabel = "2026-12-01",
            unitsFulfilled = 1
        )
        val text = ShareableRequestFormatter.format(req)
        assertTrue(text.contains("A+"))
        assertTrue(text.contains("St. Martha"))
        assertTrue(text.contains("1 fulfilled"))
    }

    @Test
    fun `validators validate iso date and donation units`() {
        assertNull(Validators.validateIsoDate("2026-12-01"))
        assertNotNull(Validators.validateIsoDate("12/01/2026"))
        assertNull(Validators.validateDonationUnits("2"))
        assertNotNull(Validators.validateDonationUnits("6"))
    }

    @Test
    fun `communityViewModel registers for camp, sets reminder notification, and joins campaign`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val notifRepo = FakeNotificationRepo()
        val vm = CommunityViewModel(FakeCommunityRepo(), notifRepo, dispatcher)

        vm.registerForCamp("camp-1")
        assertTrue(vm.camps.value.first().isRegistered)
        assertEquals(11, vm.camps.value.first().registeredCount)

        vm.toggleCampReminder("camp-1", true)
        assertTrue(vm.camps.value.first().reminderEnabled)
        assertEquals(1, notifRepo.notifications.value.size)
        assertEquals(NotificationCategory.CAMP_REMINDER, notifRepo.notifications.value.first().category)

        vm.joinCampaign("cmp-1")
        assertTrue(vm.campaigns.value.first().isJoined)
    }

    @Test
    fun `donorNetworkViewModel validates and logs donation and schedules reminder`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val notifRepo = FakeNotificationRepo()
        val vm = DonorNetworkViewModel(FakeDonorNetworkRepo(), FakeProfileRepo(), notifRepo, dispatcher)

        vm.logDonation()
        assertNotNull(vm.formState.value.dateError)
        assertNotNull(vm.formState.value.organizationError)

        vm.onDonationDateChange("2026-12-01")
        vm.onOrganizationNameChange("Central Bank")
        vm.onCityChange("Bengaluru")
        vm.onUnitsChange("1")
        vm.logDonation()

        assertEquals(1, vm.donationHistory.value.size)
        assertEquals(1, vm.donorStats.value.totalDonations)

        vm.scheduleDonationReminder()
        assertEquals(NotificationCategory.DONATION_REMINDER, notifRepo.notifications.value.first().category)
    }

    @Test
    fun `requestsViewModel coordinates donor response and progress updates`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val vm = RequestsViewModel(FakeCoordinationRequestRepo(), dispatcher)

        vm.selectTab(RequestsTab.NEARBY_REQUESTS)
        assertEquals(RequestsTab.NEARBY_REQUESTS, vm.filterState.value.activeTab)

        vm.openRequestDetail("near-1")
        vm.onResponseStatusChange(DonorResponseStatus.ACCEPTED)
        vm.onUnitsCommittedChange("2")
        vm.onResponseMessageChange("Arriving in 20 mins")
        vm.submitDonorResponse("near-1")

        assertEquals(DonorResponseStatus.ACCEPTED, vm.selectedRequest.value?.myDonorResponse)
        assertEquals(2, vm.selectedRequest.value?.unitsFulfilled)

        vm.onProgressTitleChange("Cross-match started")
        vm.onProgressDescriptionChange("Lab confirmed match")
        vm.onProgressStatusChange(RequestStatus.FULFILLED)
        vm.submitProgressUpdate("near-1")

        assertEquals(RequestStatus.FULFILLED, vm.selectedRequest.value?.status)
    }

    @Test
    fun `notificationsViewModel updates preferences and category filter`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val vm = NotificationsViewModel(FakeNotificationRepo(), dispatcher)

        vm.selectCategory(NotificationCategory.CAMP_REMINDER)
        assertEquals(NotificationCategory.CAMP_REMINDER, vm.selectedCategory.value)

        val updatedPrefs = NotificationPreferences(
            donorRequestAlerts = true,
            urgentRequestsOnly = true,
            maxAlertRadiusKm = 50,
            campReminders = false
        )
        vm.updatePreferences(updatedPrefs)
        assertEquals(50, vm.preferences.value.maxAlertRadiusKm)
        assertTrue(vm.preferences.value.urgentRequestsOnly)
    }
}
