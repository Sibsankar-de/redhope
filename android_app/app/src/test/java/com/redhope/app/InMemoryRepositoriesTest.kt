package com.redhope.app

import com.redhope.app.data.InMemoryAuthProfileRepository
import com.redhope.app.data.InMemoryBloodRequestRepository
import com.redhope.app.data.InMemoryNotificationRepository
import com.redhope.app.data.InMemoryOrganizationRepository
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.CreateBloodRequestInput
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class InMemoryRepositoriesTest {

    @Test
    fun `auth and profile repository supports register, login, donor registration, and logout`() = runTest {
        val repo = InMemoryAuthProfileRepository(startSignedIn = false)
        assertNull(repo.currentUser.value)

        val regResult = repo.register(
            fullName = "Kiran Rao",
            email = "kiran@example.org",
            phone = "+91 99887 76655",
            city = "Bengaluru",
            bloodGroup = BloodGroup.A_POSITIVE,
            password = "password123"
        )
        assertTrue(regResult.isSuccess)
        assertEquals("Kiran Rao", repo.currentUser.value?.fullName)
        assertFalse(repo.currentUser.value?.isDonor == true)

        val donorResult = repo.registerAsDonor(
            bloodGroup = BloodGroup.A_POSITIVE,
            lastDonationDate = "2026-09-01",
            medicalNotes = "Healthy"
        )
        assertTrue(donorResult.isSuccess)
        assertTrue(repo.currentUser.value?.isDonor == true)

        repo.logout()
        assertNull(repo.currentUser.value)

        val loginResult = repo.login("kiran@example.org", "password123")
        assertTrue(loginResult.isSuccess)
        assertEquals("Kiran Rao", repo.currentUser.value?.fullName)
    }

    @Test
    fun `organization repository filters by blood group and location sorted by distance`() = runTest {
        val repo = InMemoryOrganizationRepository()

        val puneResults = repo.searchOrganizations(bloodGroup = null, locationQuery = "Pune")
        assertEquals(1, puneResults.size)
        assertEquals("Pune", puneResults.first().city)

        val oNegResults = repo.searchOrganizations(bloodGroup = BloodGroup.O_NEGATIVE, locationQuery = "Bengaluru")
        assertTrue(oNegResults.all { org ->
            (org.availabilityFor(BloodGroup.O_NEGATIVE)?.unitsAvailable ?: 0) > 0
        })
        assertTrue(oNegResults.zipWithNext().all { (a, b) -> a.distanceKm <= b.distanceKm })
    }

    @Test
    fun `blood request repository creates request, advances status, and emits notifications`() = runTest {
        val notificationRepo = InMemoryNotificationRepository(initialItems = emptyList())
        val requestRepo = InMemoryBloodRequestRepository(
            notificationRepository = notificationRepo,
            initialRequests = emptyList()
        )

        val createResult = requestRepo.createRequest(
            CreateBloodRequestInput(
                patientName = "Ananya Verma",
                bloodGroup = BloodGroup.O_POSITIVE,
                unitsNeeded = 2,
                hospitalName = "City Hospital",
                city = "Bengaluru",
                contactPhone = "+91 90000 11111",
                urgency = RequestUrgency.CRITICAL,
                notes = "Urgent"
            )
        )
        assertTrue(createResult.isSuccess)
        val created = createResult.getOrThrow()
        assertEquals(RequestStatus.SUBMITTED, created.status)
        assertEquals(1, notificationRepo.notifications.value.size)

        val searching = requestRepo.advanceRequestStatus(created.id).getOrThrow()
        assertEquals(RequestStatus.SEARCHING, searching.status)

        val matched = requestRepo.advanceRequestStatus(created.id).getOrThrow()
        assertEquals(RequestStatus.MATCHED, matched.status)
        assertNotNull(matched.matchedOrganizationName)

        val cancelled = requestRepo.cancelRequest(created.id).getOrThrow()
        assertEquals(RequestStatus.CANCELLED, cancelled.status)
    }
}
