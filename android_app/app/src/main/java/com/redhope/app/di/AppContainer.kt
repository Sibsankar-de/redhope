package com.redhope.app.di

import android.content.Context
import com.redhope.app.BuildConfig
import com.redhope.app.data.local.LocalEcosystemStore
import com.redhope.app.data.local.LocalJyotiStore
import com.redhope.app.data.local.LocalPhase2Store
import com.redhope.app.data.local.SharedPreferencesTokenStore
import com.redhope.app.data.local.TokenStore
import com.redhope.app.data.notification.AndroidNotificationPresenter
import com.redhope.app.data.remote.ApiClient
import com.redhope.app.data.remote.RemoteAuthProfileRepository
import com.redhope.app.data.remote.RemoteBloodRequestRepository
import com.redhope.app.data.remote.RemoteCommunityRepository
import com.redhope.app.data.remote.RemoteDonorNetworkRepository
import com.redhope.app.data.remote.RemoteEcosystemRepository
import com.redhope.app.data.remote.RemoteJyotiRepository
import com.redhope.app.data.remote.RemoteNotificationRepository
import com.redhope.app.data.remote.RemoteOrganizationRepository
import com.redhope.app.data.remote.SseNotificationSource
import com.redhope.app.domain.repository.AuthRepository
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.repository.CommunityRepository
import com.redhope.app.domain.repository.DonorNetworkRepository
import com.redhope.app.domain.repository.EcosystemRepository
import com.redhope.app.domain.repository.JyotiRepository
import com.redhope.app.domain.repository.NotificationRepository
import com.redhope.app.domain.repository.OrganizationRepository
import com.redhope.app.domain.repository.ProfileRepository
import com.redhope.app.domain.push.PushNotificationRelay

class AppContainer(context: Context) {
    private val appContext = context.applicationContext
    private val tokenStore: TokenStore = SharedPreferencesTokenStore(appContext)
    private val localPhase2Store = LocalPhase2Store(appContext)
    private val localJyotiStore = LocalJyotiStore(appContext)
    private val localEcosystemStore = LocalEcosystemStore(appContext)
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
    val notificationRepository: NotificationRepository = RemoteNotificationRepository(apiClient, localPhase2Store)
    val bloodRequestRepository: BloodRequestRepository = RemoteBloodRequestRepository(apiClient, localPhase2Store)
    val donorNetworkRepository: DonorNetworkRepository = RemoteDonorNetworkRepository(apiClient, localPhase2Store)
    val communityRepository: CommunityRepository = RemoteCommunityRepository(apiClient, localPhase2Store)
    val ecosystemRepository: EcosystemRepository = RemoteEcosystemRepository(
        apiClient = apiClient,
        localStore = localEcosystemStore
    )
    val jyotiRepository: JyotiRepository = RemoteJyotiRepository(
        apiClient = apiClient,
        organizationRepository = organizationRepository,
        communityRepository = communityRepository,
        localStore = localJyotiStore
    )
    val pushNotificationRelay = PushNotificationRelay(
        source = SseNotificationSource(apiClient),
        presenter = AndroidNotificationPresenter(appContext),
        notificationRepository = notificationRepository,
        bloodRequestRepository = bloodRequestRepository
    )
}
