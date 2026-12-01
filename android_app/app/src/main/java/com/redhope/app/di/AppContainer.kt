package com.redhope.app.di

import com.redhope.app.data.InMemoryAuthProfileRepository
import com.redhope.app.data.InMemoryBloodRequestRepository
import com.redhope.app.data.InMemoryNotificationRepository
import com.redhope.app.data.InMemoryOrganizationRepository
import com.redhope.app.domain.repository.AuthRepository
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.repository.NotificationRepository
import com.redhope.app.domain.repository.OrganizationRepository
import com.redhope.app.domain.repository.ProfileRepository

class AppContainer {
    private val authProfileRepository = InMemoryAuthProfileRepository(startSignedIn = false)

    val authRepository: AuthRepository = authProfileRepository
    val profileRepository: ProfileRepository = authProfileRepository
    val organizationRepository: OrganizationRepository = InMemoryOrganizationRepository()
    val notificationRepository: NotificationRepository = InMemoryNotificationRepository()
    val bloodRequestRepository: BloodRequestRepository = InMemoryBloodRequestRepository(
        notificationRepository = notificationRepository
    )
}
