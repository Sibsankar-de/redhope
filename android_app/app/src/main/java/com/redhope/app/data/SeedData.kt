package com.redhope.app.data

import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.AvailabilityLevel
import com.redhope.app.domain.model.BloodAvailability
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.DonorRegistration
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.Organization
import com.redhope.app.domain.model.OrganizationType
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.domain.model.UserProfile

internal object SeedData {
    val demoUser = UserProfile(
        id = "user-demo-1",
        fullName = "Aarav Sharma",
        email = "demo@redhope.org",
        phone = "+91 98765 43210",
        city = "Bengaluru",
        bloodGroup = BloodGroup.O_POSITIVE,
        donorRegistration = DonorRegistration(
            isRegistered = true,
            isAvailable = true,
            lastDonationDate = "2026-08-14",
            medicalNotes = "Eligible regular donor"
        )
    )

    val organizations: List<Organization> = listOf(
        Organization(
            id = "org-1",
            name = "RedHope Central Blood Bank",
            type = OrganizationType.BLOOD_BANK,
            address = "42 Residency Road, Ashok Nagar",
            city = "Bengaluru",
            distanceKm = 1.8,
            phone = "+91 80 2221 4400",
            email = "desk@redhopecentral.org",
            operatingHours = "24 Hours",
            isVerified = true,
            updatedAtLabel = "Updated 15m ago",
            inventory = listOf(
                BloodAvailability(BloodGroup.O_POSITIVE, 18, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.O_NEGATIVE, 3, AvailabilityLevel.LOW),
                BloodAvailability(BloodGroup.A_POSITIVE, 12, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.A_NEGATIVE, 2, AvailabilityLevel.LOW),
                BloodAvailability(BloodGroup.B_POSITIVE, 14, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.B_NEGATIVE, 0, AvailabilityLevel.OUT_OF_STOCK),
                BloodAvailability(BloodGroup.AB_POSITIVE, 7, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.AB_NEGATIVE, 1, AvailabilityLevel.LOW)
            )
        ),
        Organization(
            id = "org-2",
            name = "St. Martha's Regional Hospital",
            type = OrganizationType.HOSPITAL,
            address = "5 Nrupathunga Road, Sampangi Rama Nagar",
            city = "Bengaluru",
            distanceKm = 3.4,
            phone = "+91 80 2227 5081",
            email = "bloodbank@stmarthas.org",
            operatingHours = "24 Hours",
            isVerified = true,
            updatedAtLabel = "Updated 40m ago",
            inventory = listOf(
                BloodAvailability(BloodGroup.O_POSITIVE, 9, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.O_NEGATIVE, 6, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.A_POSITIVE, 4, AvailabilityLevel.LOW),
                BloodAvailability(BloodGroup.A_NEGATIVE, 0, AvailabilityLevel.OUT_OF_STOCK),
                BloodAvailability(BloodGroup.B_POSITIVE, 10, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.B_NEGATIVE, 3, AvailabilityLevel.LOW),
                BloodAvailability(BloodGroup.AB_POSITIVE, 2, AvailabilityLevel.LOW),
                BloodAvailability(BloodGroup.AB_NEGATIVE, 0, AvailabilityLevel.OUT_OF_STOCK)
            )
        ),
        Organization(
            id = "org-3",
            name = "Jeevan Seva Blood Foundation",
            type = OrganizationType.NGO,
            address = "19 Indiranagar 100ft Road",
            city = "Bengaluru",
            distanceKm = 5.2,
            phone = "+91 80 4112 8900",
            email = "support@jeevanseva.org",
            operatingHours = "08:00 - 21:00",
            isVerified = true,
            updatedAtLabel = "Updated 1h ago",
            inventory = listOf(
                BloodAvailability(BloodGroup.O_POSITIVE, 5, AvailabilityLevel.LOW),
                BloodAvailability(BloodGroup.O_NEGATIVE, 0, AvailabilityLevel.OUT_OF_STOCK),
                BloodAvailability(BloodGroup.A_POSITIVE, 16, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.A_NEGATIVE, 5, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.B_POSITIVE, 8, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.B_NEGATIVE, 4, AvailabilityLevel.LOW),
                BloodAvailability(BloodGroup.AB_POSITIVE, 6, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.AB_NEGATIVE, 2, AvailabilityLevel.LOW)
            )
        ),
        Organization(
            id = "org-4",
            name = "District Civil Blood Center",
            type = OrganizationType.BLOOD_BANK,
            address = "112 Station Road, Shivajinagar",
            city = "Pune",
            distanceKm = 7.9,
            phone = "+91 20 2612 7730",
            email = "civil@punebloodcenter.org",
            operatingHours = "24 Hours",
            isVerified = true,
            updatedAtLabel = "Updated 2h ago",
            inventory = listOf(
                BloodAvailability(BloodGroup.O_POSITIVE, 22, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.O_NEGATIVE, 4, AvailabilityLevel.LOW),
                BloodAvailability(BloodGroup.A_POSITIVE, 11, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.A_NEGATIVE, 3, AvailabilityLevel.LOW),
                BloodAvailability(BloodGroup.B_POSITIVE, 19, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.B_NEGATIVE, 2, AvailabilityLevel.LOW),
                BloodAvailability(BloodGroup.AB_POSITIVE, 5, AvailabilityLevel.AVAILABLE),
                BloodAvailability(BloodGroup.AB_NEGATIVE, 1, AvailabilityLevel.LOW)
            )
        )
    )

    val initialRequests: List<BloodRequest> = listOf(
        BloodRequest(
            id = "req-101",
            patientName = "Meera Nair",
            bloodGroup = BloodGroup.O_NEGATIVE,
            unitsNeeded = 2,
            hospitalName = "St. Martha's Regional Hospital",
            city = "Bengaluru",
            contactPhone = "+91 98450 11223",
            urgency = RequestUrgency.CRITICAL,
            notes = "Scheduled emergency surgery at ICU Wing B.",
            status = RequestStatus.MATCHED,
            createdAtLabel = "Today, 09:30",
            matchedOrganizationName = "RedHope Central Blood Bank"
        ),
        BloodRequest(
            id = "req-102",
            patientName = "Rohan Kulkarni",
            bloodGroup = BloodGroup.B_POSITIVE,
            unitsNeeded = 1,
            hospitalName = "City Care Clinic",
            city = "Bengaluru",
            contactPhone = "+91 99001 44556",
            urgency = RequestUrgency.HIGH,
            notes = "Post-trauma transfusion support.",
            status = RequestStatus.SEARCHING,
            createdAtLabel = "Today, 11:15"
        )
    )

    val initialNotifications: List<AppNotification> = listOf(
        AppNotification(
            id = "notif-1",
            title = "Request Matched: O- (2 units)",
            message = "RedHope Central Blood Bank confirmed availability for Meera Nair.",
            category = NotificationCategory.REQUEST_UPDATE,
            timestampLabel = "15m ago",
            isRead = false,
            relatedRequestId = "req-101"
        ),
        AppNotification(
            id = "notif-2",
            title = "Low O- Stock Nearby",
            message = "O- inventory is running low in Bengaluru blood banks.",
            category = NotificationCategory.AVAILABILITY_ALERT,
            timestampLabel = "2h ago",
            isRead = true
        )
    )
}
