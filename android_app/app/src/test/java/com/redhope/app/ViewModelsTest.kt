package com.redhope.app

import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.DonorRegistration
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.Gender
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.NotificationPreferences
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.model.OrganizationType
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.domain.model.UserProfile
import com.redhope.app.domain.repository.AuthRepository
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.repository.NotificationRepository
import com.redhope.app.domain.repository.OrganizationRepository
import com.redhope.app.domain.repository.ProfileRepository
import com.redhope.app.ui.feature.auth.AuthViewModel
import com.redhope.app.ui.feature.notifications.NotificationsViewModel
import com.redhope.app.ui.feature.profile.ProfileViewModel
import com.redhope.app.ui.feature.requests.RequestsViewModel
import com.redhope.app.ui.feature.search.SearchViewModel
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
class ViewModelsTest {

    private class FakeAuthProfileRepo(initialUser: UserProfile? = null) : AuthRepository, ProfileRepository {
        private val state = MutableStateFlow(initialUser)
        override val currentUser: StateFlow<UserProfile?> = state
        override val profile: StateFlow<UserProfile?> = state

        override suspend fun restoreSession() = Unit

        override suspend fun login(email: String, password: String): Result<UserProfile> {
            val user = UserProfile("u1", "Aarav", email, "+91 98765 43210", "Bengaluru", "Karnataka", "MG Rd", null)
            state.value = user
            return Result.success(user)
        }

        var lastRegisterLatitude: Double? = null
        var lastRegisterLongitude: Double? = null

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
        ): Result<UserProfile> {
            lastRegisterLatitude = latitude
            lastRegisterLongitude = longitude
            val user = UserProfile("u1", fullName, email, phone, city, state, addressLine, null, age, gender, district, pincode)
            this.state.value = user
            return Result.success(user)
        }

        override suspend fun logout() {
            state.value = null
        }

        override suspend fun updateProfile(
            fullName: String,
            phone: String,
            city: String,
            state: String,
            address: String
        ): Result<UserProfile> {
            val updated = this.state.value!!.copy(fullName = fullName, phone = phone, city = city, state = state, address = address)
            this.state.value = updated
            return Result.success(updated)
        }

        override suspend fun registerAsDonor(bloodGroup: BloodGroup, lastDonationDate: String, medicalNotes: String): Result<UserProfile> {
            val updated = this.state.value!!.copy(
                donorRegistration = DonorRegistration(true, bloodGroup, true, lastDonationDate, medicalNotes)
            )
            this.state.value = updated
            return Result.success(updated)
        }

        override suspend fun updateDonorInfo(bloodGroup: BloodGroup, isAvailable: Boolean, lastDonationDate: String, medicalNotes: String): Result<UserProfile> =
            registerAsDonor(bloodGroup, lastDonationDate, medicalNotes)
    }

    private class FakeOrganizationRepo : OrganizationRepository {
        private val orgs = listOf(
            Organization("org-1", "Central Bank", OrganizationType.BLOOD_BANK, "42 Rd", "Bengaluru", "KA", 1.5, "123456", "a@b.org", "24h", true, "Verified", emptyList()),
            Organization("org-2", "Pune Bank", OrganizationType.HOSPITAL, "11 Rd", "Pune", "MH", 5.0, "654321", "c@d.org", "24h", true, "Verified", emptyList())
        )

        var lastLatitude: Double? = null
        var lastLongitude: Double? = null

        override suspend fun searchOrganizations(
            bloodGroup: BloodGroup?,
            locationQuery: String,
            latitude: Double?,
            longitude: Double?,
            radiusKm: Double?
        ): List<Organization> {
            lastLatitude = latitude
            lastLongitude = longitude
            return orgs.filter { locationQuery.isBlank() || it.city.contains(locationQuery, ignoreCase = true) }
        }

        override suspend fun getOrganizationById(id: String): Organization? =
            orgs.firstOrNull { it.id == id }
    }

    private class FakeRequestRepo : BloodRequestRepository {
        private val _requests = MutableStateFlow<List<BloodRequest>>(emptyList())
        override val requests: StateFlow<List<BloodRequest>> = _requests

        private val _nearbyRequests = MutableStateFlow<List<BloodRequest>>(emptyList())
        override val nearbyRequests: StateFlow<List<BloodRequest>> = _nearbyRequests

        val matched = MutableStateFlow<List<BloodRequest>>(emptyList())
        override val matchedRequests: StateFlow<List<BloodRequest>> = matched

        var loadedRequest: BloodRequest? = null
        val donorResponseRefreshes = mutableListOf<String>()

        override suspend fun refreshMatchedRequests(): Result<Unit> = Result.success(Unit)

        override suspend fun loadRequest(requestId: String): Result<BloodRequest> =
            loadedRequest?.let { Result.success(it) } ?: Result.failure(IllegalStateException("not found"))

        override suspend fun refreshDonorResponses(requestId: String): Result<Unit> {
            donorResponseRefreshes += requestId
            return Result.success(Unit)
        }

        override suspend fun refreshRequests(): Result<Unit> = Result.success(Unit)

        override suspend fun refreshNearbyRequests(bloodGroup: BloodGroup?, locationQuery: String): Result<Unit> =
            Result.success(Unit)

        override suspend fun createRequest(input: CreateBloodRequestInput): Result<BloodRequest> {
            val created = BloodRequest(
                id = "req-1",
                patientName = input.patientName,
                bloodGroup = input.bloodGroup,
                unitsNeeded = input.unitsNeeded,
                hospitalName = input.hospitalName,
                address = input.address,
                city = input.city,
                state = input.state,
                contactPhone = input.contactPhone,
                urgency = input.urgency,
                notes = input.notes,
                status = RequestStatus.OPEN,
                createdAtLabel = "2026-12-01"
            )
            _requests.value = listOf(created) + _requests.value
            return Result.success(created)
        }

        override suspend fun cancelRequest(requestId: String): Result<BloodRequest> {
            val updated = _requests.value.first { it.id == requestId }.copy(status = RequestStatus.CANCELLED)
            _requests.value = _requests.value.map { if (it.id == requestId) updated else it }
            return Result.success(updated)
        }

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

    private class FakeNotificationRepo : NotificationRepository {
        private val _notifications = MutableStateFlow(
            listOf(AppNotification("n1", "Alert", "Body", NotificationCategory.REQUEST_UPDATE, "Today", false, "req-1"))
        )
        override val notifications: StateFlow<List<AppNotification>> = _notifications

        private val _preferences = MutableStateFlow(NotificationPreferences())
        override val preferences: StateFlow<NotificationPreferences> = _preferences

        override suspend fun refreshNotifications(): Result<Unit> = Result.success(Unit)
        override suspend fun markAsRead(notificationId: String) {
            _notifications.value = _notifications.value.map { if (it.id == notificationId) it.copy(isRead = true) else it }
        }
        override suspend fun markAllAsRead() {
            _notifications.value = _notifications.value.map { it.copy(isRead = true) }
        }
        override suspend fun updatePreferences(preferences: NotificationPreferences): Result<NotificationPreferences> {
            _preferences.value = preferences
            return Result.success(preferences)
        }
        override suspend fun recordLocalReminder(
            title: String,
            message: String,
            category: NotificationCategory,
            relatedRequestId: String?
        ) = Unit
    }

    @Test
    fun `authViewModel validates login and signs in`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val vm = AuthViewModel(FakeAuthProfileRepo(), dispatcher)

        vm.submitLogin()
        assertNotNull(vm.loginState.value.emailError)
        assertNotNull(vm.loginState.value.passwordError)

        vm.onLoginEmailChange("user@redhope.org")
        vm.onLoginPasswordChange("password123")
        vm.submitLogin()
        assertEquals("user@redhope.org", vm.currentUser.value?.email)
    }

    @Test
    fun `searchViewModel filters organizations and opens detail`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val vm = SearchViewModel(FakeOrganizationRepo(), dispatcher)

        assertEquals(2, vm.uiState.value.organizations.size)
        vm.onLocationQueryChange("Pune")
        assertEquals(1, vm.uiState.value.organizations.size)
        vm.openOrganization("org-1")
        assertEquals("org-1", vm.uiState.value.selectedOrganization?.id)
    }

    @Test
    fun `requestsViewModel validates and submits emergency request`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val vm = RequestsViewModel(FakeRequestRepo(), dispatcher)

        var succeeded = false
        vm.submitRequest { succeeded = true }
        assertTrue(!succeeded)
        assertNotNull(vm.formState.value.patientNameError)
        assertNotNull(vm.formState.value.addressError)
        assertNotNull(vm.formState.value.stateError)

        vm.onPatientNameChange("Vikram")
        vm.onBloodGroupChange(BloodGroup.B_POSITIVE)
        vm.onUnitsChange("2")
        vm.onHospitalNameChange("Apollo")
        vm.onAddressChange("123 Main St")
        vm.onCityChange("Bengaluru")
        vm.onStateChange("Karnataka")
        vm.onContactPhoneChange("+91 98765 00000")
        vm.onUrgencyChange(RequestUrgency.HIGH)
        vm.submitRequest { succeeded = true }

        assertTrue(succeeded)
        assertEquals(1, vm.requests.value.size)
    }

    @Test
    fun `requestsViewModel opens a request from a notification that is in no loaded list`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val repo = FakeRequestRepo()
        repo.loadedRequest = BloodRequest(
            id = "req-alert",
            patientName = "Asha",
            bloodGroup = BloodGroup.O_POSITIVE,
            unitsNeeded = 2,
            hospitalName = "SSKM",
            address = "AJC Bose Rd",
            city = "Kolkata",
            state = "WB",
            contactPhone = "9876543210",
            urgency = RequestUrgency.CRITICAL,
            notes = "",
            status = RequestStatus.OPEN,
            createdAtLabel = "Today"
        )
        val vm = RequestsViewModel(repo, dispatcher)

        vm.openRequestDetail("req-alert")

        assertEquals("req-alert", vm.selectedRequest.value?.id)
        assertTrue(repo.donorResponseRefreshes.isEmpty())
    }

    @Test
    fun `requestsViewModel refreshes donor responses when the requester opens their own request`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val repo = FakeRequestRepo()
        val vm = RequestsViewModel(repo, dispatcher)
        val created = repo.createRequest(
            CreateBloodRequestInput(
                patientName = "Vikram",
                bloodGroup = BloodGroup.B_POSITIVE,
                unitsNeeded = 1,
                hospitalName = "Apollo",
                address = "123 Main St",
                city = "Bengaluru",
                state = "Karnataka",
                contactPhone = "9876500000",
                urgency = RequestUrgency.HIGH,
                notes = ""
            )
        ).getOrThrow()

        vm.openRequestDetail(created.id)

        assertEquals(listOf(created.id), repo.donorResponseRefreshes)
    }

    @Test
    fun `profileViewModel and notificationsViewModel update state`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val repo = FakeAuthProfileRepo(
            UserProfile("u1", "Aarav", "a@b.org", "+91 98765 43210", "Bengaluru", "Karnataka", "MG Rd", null)
        )
        val profileVm = ProfileViewModel(repo, dispatcher)
        profileVm.onCityChange("Mysuru")
        profileVm.saveProfile()
        assertEquals("Mysuru", repo.profile.value?.city)
        assertNull(profileVm.uiState.value.errorMessage)

        val notifVm = NotificationsViewModel(FakeNotificationRepo(), dispatcher)
        notifVm.markAllAsRead()
        assertTrue(notifVm.notifications.value.all { it.isRead })
    }

    @Test
    fun `authViewModel validates interactive register slides step by step`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val repo = FakeAuthProfileRepo()
        val vm = AuthViewModel(repo, dispatcher)

        assertTrue(!vm.validateRegisterStep(0))
        assertNotNull(vm.registerState.value.fullNameError)
        assertNotNull(vm.registerState.value.phoneError)
        assertNotNull(vm.registerState.value.ageError)
        assertNotNull(vm.registerState.value.genderError)
        assertNull(vm.registerState.value.emailError)

        vm.onRegisterNameChange("Aarav Sharma")
        vm.onRegisterPhoneChange("+91 98765 43210")
        vm.onRegisterAgeChange("26")
        vm.onRegisterGenderChange(Gender.MALE)
        assertTrue(vm.validateRegisterStep(0))
        assertNull(vm.registerState.value.fullNameError)
        assertNull(vm.registerState.value.phoneError)
        assertNull(vm.registerState.value.ageError)
        assertNull(vm.registerState.value.genderError)

        assertTrue(!vm.validateRegisterStep(1))
        assertNotNull(vm.registerState.value.cityError)

        vm.onRegisterCityChange("Bengaluru")
        assertTrue(vm.validateRegisterStep(1))

        assertTrue(vm.validateRegisterStep(2))
        vm.onRegisterBloodGroupChange(BloodGroup.O_POSITIVE)
        assertTrue(vm.validateRegisterStep(2))

        assertTrue(!vm.validateRegisterStep(3))
        assertNotNull(vm.registerState.value.passwordError)

        vm.onRegisterPasswordChange("StrongPass123")
        assertTrue(vm.validateRegisterStep(3))

        vm.submitRegister()
        assertEquals("Aarav Sharma", vm.currentUser.value?.fullName)
        assertEquals(26, vm.currentUser.value?.age)
        assertEquals(Gender.MALE, vm.currentUser.value?.gender)
    }

    @Test
    fun `authViewModel and searchViewModel pass live location coordinates when detected`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val authRepo = FakeAuthProfileRepo()
        val authVm = AuthViewModel(authRepo, dispatcher)

        authVm.onRegisterNameChange("Aarav Sharma")
        authVm.onRegisterPhoneChange("+91 98765 43210")
        authVm.onRegisterAgeChange("25")
        authVm.onRegisterGenderChange(Gender.FEMALE)
        authVm.onRegisterLocationDetected(
            latitude = 12.9716,
            longitude = 77.5946,
            city = "Bengaluru",
            state = "Karnataka",
            addressLine = "MG Road, Indiranagar",
            district = "Bengaluru Urban",
            pincode = "560038"
        )
        authVm.onRegisterPasswordChange("StrongPass123")
        authVm.submitRegister()

        assertEquals(12.9716, authRepo.lastRegisterLatitude)
        assertEquals(77.5946, authRepo.lastRegisterLongitude)
        assertEquals("MG Road, Indiranagar", authVm.currentUser.value?.address)
        assertEquals("Bengaluru Urban", authVm.currentUser.value?.district)
        assertEquals("560038", authVm.currentUser.value?.pincode)

        val orgRepo = FakeOrganizationRepo()
        val searchVm = SearchViewModel(orgRepo, dispatcher)
        searchVm.onUseLiveLocation(12.9716, 77.5946, "Bengaluru")

        assertTrue(searchVm.uiState.value.isUsingLiveLocation)
        assertEquals(12.9716, orgRepo.lastLatitude)
        assertEquals(77.5946, orgRepo.lastLongitude)

        searchVm.onLocationQueryChange("Pune")
        assertTrue(!searchVm.uiState.value.isUsingLiveLocation)
        assertNull(orgRepo.lastLatitude)
    }
}
