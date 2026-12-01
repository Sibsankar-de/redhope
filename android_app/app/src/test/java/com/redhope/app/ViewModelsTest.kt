package com.redhope.app

import com.redhope.app.data.InMemoryAuthProfileRepository
import com.redhope.app.data.InMemoryBloodRequestRepository
import com.redhope.app.data.InMemoryNotificationRepository
import com.redhope.app.data.InMemoryOrganizationRepository
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.ui.feature.auth.AuthViewModel
import com.redhope.app.ui.feature.notifications.NotificationsViewModel
import com.redhope.app.ui.feature.profile.ProfileViewModel
import com.redhope.app.ui.feature.requests.RequestsViewModel
import com.redhope.app.ui.feature.search.SearchViewModel
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class ViewModelsTest {

    @Test
    fun `authViewModel validates login and signs in with demo credentials`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val authRepo = InMemoryAuthProfileRepository(startSignedIn = false)
        val vm = AuthViewModel(authRepo, dispatcher)

        vm.submitLogin()
        assertNotNull(vm.loginState.value.emailError)
        assertNotNull(vm.loginState.value.passwordError)

        vm.fillDemoCredentials()
        vm.submitLogin()
        assertNotNull(vm.currentUser.value)
        assertEquals("demo@redhope.org", vm.currentUser.value?.email)
    }

    @Test
    fun `searchViewModel filters organizations and opens detail`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val vm = SearchViewModel(InMemoryOrganizationRepository(), dispatcher)

        assertTrue(vm.uiState.value.organizations.isNotEmpty())

        vm.onLocationQueryChange("Pune")
        assertEquals(1, vm.uiState.value.organizations.size)

        vm.clearFilters()
        assertTrue(vm.uiState.value.organizations.size > 1)

        vm.openOrganization("org-1")
        assertEquals("org-1", vm.uiState.value.selectedOrganization?.id)
    }

    @Test
    fun `requestsViewModel validates and submits emergency request`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val notifRepo = InMemoryNotificationRepository(emptyList())
        val requestRepo = InMemoryBloodRequestRepository(notifRepo, emptyList())
        val vm = RequestsViewModel(requestRepo, dispatcher)

        var succeeded = false
        vm.submitRequest { succeeded = true }
        assertTrue(!succeeded)
        assertNotNull(vm.formState.value.patientNameError)

        vm.onPatientNameChange("Vikram")
        vm.onBloodGroupChange(BloodGroup.B_POSITIVE)
        vm.onUnitsChange("2")
        vm.onHospitalNameChange("Apollo")
        vm.onCityChange("Bengaluru")
        vm.onContactPhoneChange("+91 98765 00000")
        vm.onUrgencyChange(RequestUrgency.HIGH)
        vm.submitRequest { succeeded = true }

        assertTrue(succeeded)
        assertEquals(1, vm.requests.value.size)
        assertEquals(1, notifRepo.notifications.value.size)
    }

    @Test
    fun `profileViewModel and notificationsViewModel update state`() = runTest {
        val dispatcher = UnconfinedTestDispatcher(testScheduler)
        val authRepo = InMemoryAuthProfileRepository(startSignedIn = true)
        val profileVm = ProfileViewModel(authRepo, dispatcher)

        profileVm.onCityChange("Mysuru")
        profileVm.saveProfile()
        assertEquals("Mysuru", authRepo.profile.value?.city)

        val notifRepo = InMemoryNotificationRepository()
        val notifVm = NotificationsViewModel(notifRepo, dispatcher)
        assertTrue(notifVm.notifications.value.any { !it.isRead })
        notifVm.markAllAsRead()
        assertTrue(notifVm.notifications.value.all { it.isRead })
        assertNull(profileVm.uiState.value.errorMessage)
    }
}
