package com.redhope.app.di

import android.content.Context
import com.redhope.app.BuildConfig
import com.redhope.app.data.local.SharedPreferencesTokenStore
import com.redhope.app.data.local.TokenStore
import com.redhope.app.data.remote.ApiClient
import com.redhope.app.data.remote.RemoteAuthProfileRepository
import com.redhope.app.data.remote.RemoteBloodRequestRepository
import com.redhope.app.data.remote.RemoteNotificationRepository
import com.redhope.app.data.remote.RemoteOrganizationRepository
import com.redhope.app.domain.repository.AuthRepository
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.repository.NotificationRepository
import com.redhope.app.domain.repository.OrganizationRepository
import com.redhope.app.domain.repository.ProfileRepository

class AppContainer(context: Context) {
    private val tokenStore: TokenStore = SharedPreferencesTokenStore(context.applicationContext)
    private val apiClient = ApiClient(
        baseUrl = BuildConfig.API_BASE_URL,
        tokenStore = tokenStore
    )

    private val authProfileRepository = RemoteAuthProfileRepository(
        apiClient = apiClient,
        tokenStore = tokenStore
    )

    val authRepository: AuthRepository = authProfileRepository
    val profileRepository: ProfileRepository = authProfileRepository
    val organizationRepository: OrganizationRepository = RemoteOrganizationRepository(apiClient)
    val notificationRepository: NotificationRepository = RemoteNotificationRepository(apiClient)
    val bloodRequestRepository: BloodRequestRepository = RemoteBloodRequestRepository(apiClient)
}
