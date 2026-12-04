package com.redhope.app.ui.navigation

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Explore
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.VolunteerActivism
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FloatingActionButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.redhope.app.di.AppContainer
import com.redhope.app.domain.model.FeedbackTargetType
import com.redhope.app.domain.model.JyotiNavigationTarget
import com.redhope.app.ui.components.JyotiAiLogo
import com.redhope.app.ui.feature.auth.AuthViewModel
import com.redhope.app.ui.feature.auth.LoginScreen
import com.redhope.app.ui.feature.auth.OnboardingScreen
import com.redhope.app.ui.feature.auth.RegisterScreen
import com.redhope.app.ui.feature.community.CommunityScreen
import com.redhope.app.ui.feature.community.CommunityTab
import com.redhope.app.ui.feature.community.CommunityViewModel
import com.redhope.app.ui.feature.donor.DonorNetworkScreen
import com.redhope.app.ui.feature.donor.DonorNetworkViewModel
import com.redhope.app.ui.feature.ecosystem.EcosystemPartnersScreen
import com.redhope.app.ui.feature.ecosystem.EcosystemViewModel
import com.redhope.app.ui.feature.home.HomeScreen
import com.redhope.app.ui.feature.jyoti.JyotiScreen
import com.redhope.app.ui.feature.jyoti.JyotiViewModel
import com.redhope.app.ui.feature.notifications.NotificationPermissionEffect
import com.redhope.app.ui.feature.notifications.NotificationPreferencesScreen
import com.redhope.app.ui.feature.notifications.NotificationsScreen
import com.redhope.app.ui.feature.notifications.NotificationsViewModel
import com.redhope.app.ui.feature.profile.EditProfileScreen
import com.redhope.app.ui.feature.profile.ProfileScreen
import com.redhope.app.ui.feature.profile.ProfileViewModel
import com.redhope.app.ui.feature.requests.CreateRequestScreen
import com.redhope.app.ui.feature.requests.RequestDetailScreen
import com.redhope.app.ui.feature.requests.RequestsScreen
import com.redhope.app.ui.feature.requests.RequestsViewModel
import com.redhope.app.ui.feature.search.OrganizationDetailScreen
import com.redhope.app.ui.feature.search.SearchScreen
import com.redhope.app.ui.feature.search.SearchViewModel
import com.redhope.app.ui.feature.settings.SettingsScreen
import com.redhope.app.ui.theme.LocalAppStrings
import com.redhope.app.ui.theme.RedHopeElevation
import com.redhope.app.ui.theme.appStringsFor
import com.redhope.app.ui.theme.applyAppLocale
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private object Routes {
    const val ONBOARDING = "onboarding"
    const val LOGIN = "login"
    const val REGISTER = "register"
    const val HOME = "home"
    const val SEARCH = "search"
    const val ORGANIZATION_DETAIL = "organization_detail"
    const val REQUESTS = "requests"
    const val REQUEST_DETAIL = "request_detail"
    const val CREATE_REQUEST = "create_request"
    const val COMMUNITY = "community"
    const val DONOR_HUB = "donor_hub"
    const val NOTIFICATIONS = "notifications"
    const val NOTIFICATION_PREFERENCES = "notification_preferences"
    const val PROFILE = "profile"
    const val EDIT_PROFILE = "edit_profile"
    const val SETTINGS = "settings"
    const val JYOTI = "jyoti"
    const val ECOSYSTEM_PARTNERS = "ecosystem_partners"
}

private enum class TopLevelTab(
    val route: String,
    val label: String,
    val icon: ImageVector
) {
    HOME(Routes.HOME, "Home", Icons.Outlined.Home),
    EXPLORE(Routes.SEARCH, "Explore", Icons.Outlined.Explore),
    DONATE(Routes.COMMUNITY, "Donate", Icons.Outlined.VolunteerActivism),
    PROFILE(Routes.PROFILE, "Profile", Icons.Outlined.Person)
}

@Composable
fun RedHopeApp(
    container: AppContainer,
    pendingRequestId: String? = null,
    onPendingRequestOpened: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val authViewModel = remember(container) { AuthViewModel(container.authRepository) }
    val currentUser by authViewModel.currentUser.collectAsState()
    val appPrefs by container.ecosystemRepository.preferences.collectAsState()
    val context = LocalContext.current

    LaunchedEffect(appPrefs.preferredLanguage) {
        applyAppLocale(context, appPrefs.preferredLanguage)
    }

    CompositionLocalProvider(
        LocalAppStrings provides appStringsFor(appPrefs.preferredLanguage)
    ) {
        if (currentUser == null) {
        val navController = rememberNavController()
        val loginState by authViewModel.loginState.collectAsState()
        val registerState by authViewModel.registerState.collectAsState()

        val strings = LocalAppStrings.current

    Scaffold(
            modifier = modifier.fillMaxSize(),
            containerColor = MaterialTheme.colorScheme.background
        ) { innerPadding ->
            NavHost(
                navController = navController,
                startDestination = Routes.ONBOARDING,
                modifier = Modifier.padding(innerPadding)
            ) {
                composable(Routes.ONBOARDING) {
                    OnboardingScreen(
                        onGetStarted = { navController.navigate(Routes.REGISTER) },
                        onSignIn = { navController.navigate(Routes.LOGIN) }
                    )
                }
                composable(Routes.LOGIN) {
                    LoginScreen(
                        state = loginState,
                        onEmailChange = authViewModel::onLoginEmailChange,
                        onPasswordChange = authViewModel::onLoginPasswordChange,
                        onSubmit = authViewModel::submitLogin,
                        onNavigateToRegister = { navController.navigate(Routes.REGISTER) },
                        onNavigateToOnboarding = {
                            navController.popBackStack(Routes.ONBOARDING, inclusive = false)
                        }
                    )
                }
                composable(Routes.REGISTER) {
                    RegisterScreen(
                        state = registerState,
                        onNameChange = authViewModel::onRegisterNameChange,
                        onEmailChange = authViewModel::onRegisterEmailChange,
                        onPhoneChange = authViewModel::onRegisterPhoneChange,
                        onAgeChange = authViewModel::onRegisterAgeChange,
                        onGenderChange = authViewModel::onRegisterGenderChange,
                        onAddressLineChange = authViewModel::onRegisterAddressLineChange,
                        onCityChange = authViewModel::onRegisterCityChange,
                        onDistrictChange = authViewModel::onRegisterDistrictChange,
                        onStateChange = authViewModel::onRegisterStateChange,
                        onPincodeChange = authViewModel::onRegisterPincodeChange,
                        onBloodGroupChange = authViewModel::onRegisterBloodGroupChange,
                        onPasswordChange = authViewModel::onRegisterPasswordChange,
                        onValidateStep = authViewModel::validateRegisterStep,
                        onSubmit = authViewModel::submitRegister,
                        onLocationDetecting = authViewModel::onRegisterLocationDetecting,
                        onLocationDetected = authViewModel::onRegisterLocationDetected,
                        onLocationError = authViewModel::onRegisterLocationError,
                        onNavigateToLogin = {
                            navController.navigate(Routes.LOGIN) {
                                launchSingleTop = true
                            }
                        }
                    )
                }
            }
        }
    } else {
        AuthenticatedShell(
            container = container,
            onLogout = authViewModel::logout,
            pendingRequestId = pendingRequestId,
            onPendingRequestOpened = onPendingRequestOpened,
            modifier = modifier
        )
    }
    }
}

@Composable
private fun AuthenticatedShell(
    container: AppContainer,
    onLogout: () -> Unit,
    pendingRequestId: String?,
    onPendingRequestOpened: () -> Unit,
    modifier: Modifier = Modifier
) {
    val navController = rememberNavController()

    NotificationPermissionEffect()
    LaunchedEffect(container) {
        container.pushNotificationRelay.run()
    }
    val searchViewModel = remember(container) { SearchViewModel(container.organizationRepository) }
    val requestsViewModel = remember(container) { RequestsViewModel(container.bloodRequestRepository) }
    val communityViewModel = remember(container) {
        CommunityViewModel(
            communityRepository = container.communityRepository,
            notificationRepository = container.notificationRepository,
            profileRepository = container.profileRepository,
            ecosystemRepository = container.ecosystemRepository
        )
    }
    val ecosystemViewModel = remember(container) {
        EcosystemViewModel(container.ecosystemRepository)
    }
    val donorNetworkViewModel = remember(container) {
        DonorNetworkViewModel(
            container.donorNetworkRepository,
            container.profileRepository,
            container.notificationRepository
        )
    }
    val notificationsViewModel = remember(container) { NotificationsViewModel(container.notificationRepository) }
    val profileViewModel = remember(container) { ProfileViewModel(container.profileRepository) }
    val jyotiViewModel = remember(container) {
        JyotiViewModel(
            jyotiRepository = container.jyotiRepository,
            profileRepository = container.profileRepository,
            donorNetworkRepository = container.donorNetworkRepository,
            communityRepository = container.communityRepository,
            bloodRequestRepository = container.bloodRequestRepository,
            notificationRepository = container.notificationRepository
        )
    }

    val searchState by searchViewModel.uiState.collectAsState()
    val requests by requestsViewModel.requests.collectAsState()
    val nearbyRequests by requestsViewModel.nearbyRequests.collectAsState()
    val matchedRequests by requestsViewModel.matchedRequests.collectAsState()
    val requestsFilterState by requestsViewModel.filterState.collectAsState()
    val selectedRequest by requestsViewModel.selectedRequest.collectAsState()
    val coordinationState by requestsViewModel.coordinationState.collectAsState()
    val requestsError by requestsViewModel.errorMessage.collectAsState()
    val requestFormState by requestsViewModel.formState.collectAsState()
    val communityState by communityViewModel.uiState.collectAsState()
    val camps by communityViewModel.camps.collectAsState()
    val campaigns by communityViewModel.campaigns.collectAsState()
    val donorStats by donorNetworkViewModel.donorStats.collectAsState()
    val donationHistory by donorNetworkViewModel.donationHistory.collectAsState()
    val donorFormState by donorNetworkViewModel.formState.collectAsState()
    val notifications by notificationsViewModel.notifications.collectAsState()
    val selectedNotificationCategory by notificationsViewModel.selectedCategory.collectAsState()
    val notificationPreferences by notificationsViewModel.preferences.collectAsState()
    val profileState by profileViewModel.uiState.collectAsState()
    val jyotiState by jyotiViewModel.uiState.collectAsState()
    val jyotiVoiceState by jyotiViewModel.voiceState.collectAsState()
    val ecosystemState by ecosystemViewModel.uiState.collectAsState()
    val ecosystemPartners by ecosystemViewModel.partners.collectAsState()
    val ecosystemInitiatives by ecosystemViewModel.initiatives.collectAsState()
    val ecosystemFeedback by ecosystemViewModel.feedbackList.collectAsState()
    val ecosystemPreferences by ecosystemViewModel.preferences.collectAsState()

    val unreadCount = notifications.count { !it.isRead }
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route
    val showBottomBar = currentRoute in TopLevelTab.entries.map { it.route }
    var isFabCollapsed by remember { mutableStateOf(false) }

    LaunchedEffect(currentRoute) {
        isFabCollapsed = false
    }

    val openRequestDetail: (String) -> Unit = { requestId ->
        requestsViewModel.openRequestDetail(requestId)
        navController.navigate(Routes.REQUEST_DETAIL) { launchSingleTop = true }
    }

    LaunchedEffect(pendingRequestId) {
        if (pendingRequestId != null) {
            openRequestDetail(pendingRequestId)
            onPendingRequestOpened()
        }
    }

    LaunchedEffect(ecosystemPreferences.effectiveJyotiLanguage) {
        if (jyotiState.activeConversationId == null && jyotiState.messages.isEmpty()) {
            jyotiViewModel.onLanguageSelected(ecosystemPreferences.effectiveJyotiLanguage)
        }
    }

    val strings = LocalAppStrings.current

    LaunchedEffect(ecosystemPreferences.effectiveJyotiLanguage) {
        if (jyotiState.activeConversationId == null && jyotiState.messages.isEmpty()) {
            jyotiViewModel.onLanguageSelected(ecosystemPreferences.effectiveJyotiLanguage)
        }
    }

    Scaffold(
        modifier = modifier.fillMaxSize(),
        containerColor = MaterialTheme.colorScheme.background,
        floatingActionButton = {
            if (showBottomBar) {
                ExtendedFloatingActionButton(
                    onClick = {
                        jyotiViewModel.setCurrentScreen(currentRoute ?: Routes.HOME)
                        jyotiViewModel.clearConversation()
                        jyotiViewModel.onLanguageSelected(ecosystemPreferences.effectiveJyotiLanguage)
                        navController.navigate(Routes.JYOTI)
                    },
                    expanded = !isFabCollapsed,
                    shape = CircleShape,
                    containerColor = MaterialTheme.colorScheme.surface,
                    contentColor = MaterialTheme.colorScheme.onSurface,
                    elevation = FloatingActionButtonDefaults.elevation(
                        defaultElevation = RedHopeElevation.floating,
                        pressedElevation = RedHopeElevation.interactive,
                        focusedElevation = RedHopeElevation.floating,
                        hoveredElevation = RedHopeElevation.floating
                    ),
                    icon = {
                        JyotiAiLogo(size = 32.dp)
                    },
                    text = {
                        Text(
                            text = strings.askJyoti,
                            style = MaterialTheme.typography.labelLarge
                        )
                    }
                )
            }
        },
        bottomBar = {
            if (showBottomBar) {
                NavigationBar(
                    containerColor = MaterialTheme.colorScheme.surface,
                    tonalElevation = RedHopeElevation.interactive
                ) {
                    TopLevelTab.entries.forEach { tab ->
                        val selected = currentRoute == tab.route
                        val tabLabel = when (tab) {
                            TopLevelTab.HOME -> strings.navHome
                            TopLevelTab.EXPLORE -> strings.navExplore
                            TopLevelTab.DONATE -> strings.navDonate
                            TopLevelTab.PROFILE -> strings.navProfile
                        }
                        NavigationBarItem(
                            selected = selected,
                            onClick = {
                                navController.navigateToTopLevelTab(tab.route)
                            },
                            icon = {
                                Icon(imageVector = tab.icon, contentDescription = tabLabel)
                            },
                            label = {
                                Text(
                                    text = tabLabel,
                                    style = MaterialTheme.typography.labelSmall
                                )
                            },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = MaterialTheme.colorScheme.primary,
                                selectedTextColor = MaterialTheme.colorScheme.primary,
                                indicatorColor = MaterialTheme.colorScheme.primaryContainer,
                                unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                                unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = Routes.HOME,
            modifier = Modifier
                .padding(innerPadding)
                .consumeWindowInsets(innerPadding)
        ) {
            composable(Routes.HOME) {
                val homeScope = rememberCoroutineScope()
                var isHomeRefreshing by remember { mutableStateOf(false) }

                HomeScreen(
                    campaigns = campaigns,
                    unreadAlertsCount = unreadCount,
                    isRefreshing = isHomeRefreshing,
                    onRefresh = {
                        if (!isHomeRefreshing) {
                            homeScope.launch {
                                isHomeRefreshing = true
                                communityViewModel.refresh()
                                notificationsViewModel.refresh()
                                delay(400L)
                                isHomeRefreshing = false
                            }
                        }
                    },
                    onJoinCampaign = communityViewModel::joinCampaign,
                    onOpenSearch = { navController.navigateToTopLevelTab(Routes.SEARCH) },
                    onOpenRequests = { navController.navigate(Routes.REQUESTS) },
                    onOpenAlerts = { navController.navigate(Routes.NOTIFICATIONS) },
                    onOpenDonorHub = { navController.navigate(Routes.DONOR_HUB) },
                    onOpenCommunity = { navController.navigateToTopLevelTab(Routes.COMMUNITY) },
                    onOpenPartners = { navController.navigate(Routes.ECOSYSTEM_PARTNERS) },
                    onOpenJyoti = {
                        jyotiViewModel.setCurrentScreen(Routes.HOME)
                        jyotiViewModel.clearConversation()
                        jyotiViewModel.onLanguageSelected(ecosystemPreferences.effectiveJyotiLanguage)
                        navController.navigate(Routes.JYOTI)
                    },
                    onScrollChanged = { isFabCollapsed = it }
                )
            }

            composable(Routes.SEARCH) {
                SearchScreen(
                    state = searchState,
                    onBloodGroupSelected = searchViewModel::onBloodGroupSelected,
                    onLocationQueryChange = searchViewModel::onLocationQueryChange,
                    onClearFilters = searchViewModel::clearFilters,
                    onBack = { navController.popBackStack() },
                    onOrganizationClick = { orgId ->
                        searchViewModel.openOrganization(orgId)
                        navController.navigate(Routes.ORGANIZATION_DETAIL)
                    },
                    onNaturalLanguageQueryChange = searchViewModel::onNaturalLanguageQueryChange,
                    onApplyNaturalLanguageSearch = {
                        val query = searchState.naturalLanguageQuery.trim()
                        if (query.isNotEmpty()) {
                            jyotiViewModel.setCurrentScreen(Routes.SEARCH)
                            jyotiViewModel.clearConversation()
                            jyotiViewModel.sendQuickPrompt(query)
                            searchViewModel.onNaturalLanguageQueryChange("")
                            navController.navigate(Routes.JYOTI)
                        }
                    },
                    onOpenEcosystemPartners = { navController.navigate(Routes.ECOSYSTEM_PARTNERS) },
                    onLocationDetecting = searchViewModel::onLocationDetecting,
                    onUseLiveLocation = searchViewModel::onUseLiveLocation,
                    onClearLiveLocation = searchViewModel::onClearLiveLocation,
                    onLocationError = searchViewModel::onLocationError
                )
            }

            composable(Routes.ORGANIZATION_DETAIL) {
                val org = searchState.selectedOrganization
                if (org != null) {
                    OrganizationDetailScreen(
                        organization = org,
                        onBack = {
                            searchViewModel.closeOrganization()
                            navController.popBackStack()
                        },
                        onRequestBloodClick = { selectedOrg ->
                            requestsViewModel.prefillFromOrganization(selectedOrg)
                            navController.navigate(Routes.CREATE_REQUEST)
                        },
                        onGiveFeedbackClick = { selectedOrg ->
                            ecosystemViewModel.setFeedbackTarget(
                                type = FeedbackTargetType.ORGANIZATION,
                                id = selectedOrg.id,
                                name = selectedOrg.name
                            )
                            navController.navigate(Routes.ECOSYSTEM_PARTNERS)
                        }
                    )
                }
            }

            composable(Routes.REQUESTS) {
                RequestsScreen(
                    requests = requests,
                    nearbyRequests = nearbyRequests,
                    matchedRequests = matchedRequests,
                    filterState = requestsFilterState,
                    errorMessage = requestsError,
                    onTabSelected = requestsViewModel::selectTab,
                    onNearbyBloodGroupSelected = requestsViewModel::onNearbyBloodGroupSelected,
                    onNearbyLocationQueryChange = requestsViewModel::onNearbyLocationQueryChange,
                    onClearNearbyFilters = requestsViewModel::clearNearbyFilters,
                    onBack = { navController.popBackStack() },
                    onScrollChanged = { isFabCollapsed = it },
                    onCreateNewClick = { navController.navigate(Routes.CREATE_REQUEST) },
                    onOpenRequestDetail = openRequestDetail,
                    onCancelRequestClick = requestsViewModel::cancelRequest
                )
            }

            composable(Routes.REQUEST_DETAIL) {
                val request = selectedRequest
                if (request != null) {
                    RequestDetailScreen(
                        request = request,
                        coordinationState = coordinationState,
                        onResponseStatusChange = requestsViewModel::onResponseStatusChange,
                        onUnitsCommittedChange = requestsViewModel::onUnitsCommittedChange,
                        onResponseMessageChange = requestsViewModel::onResponseMessageChange,
                        onSubmitDonorResponse = { requestsViewModel.submitDonorResponse(request.id) },
                        onProgressTitleChange = requestsViewModel::onProgressTitleChange,
                        onProgressDescriptionChange = requestsViewModel::onProgressDescriptionChange,
                        onProgressStatusChange = requestsViewModel::onProgressStatusChange,
                        onSubmitProgressUpdate = { requestsViewModel.submitProgressUpdate(request.id) },
                        onFlagReasonChange = requestsViewModel::onFlagReasonChange,
                        onFlagDetailsChange = requestsViewModel::onFlagDetailsChange,
                        onSubmitFlagRequest = { requestsViewModel.submitFlagRequest(request.id) },
                        onBack = {
                            requestsViewModel.closeRequestDetail()
                            navController.popBackStack()
                        }
                    )
                }
            }

            composable(Routes.CREATE_REQUEST) {
                CreateRequestScreen(
                    state = requestFormState,
                    onPatientNameChange = requestsViewModel::onPatientNameChange,
                    onBloodGroupChange = requestsViewModel::onBloodGroupChange,
                    onUnitsChange = requestsViewModel::onUnitsChange,
                    onHospitalNameChange = requestsViewModel::onHospitalNameChange,
                    onAddressChange = requestsViewModel::onAddressChange,
                    onCityChange = requestsViewModel::onCityChange,
                    onStateChange = requestsViewModel::onStateChange,
                    onContactPhoneChange = requestsViewModel::onContactPhoneChange,
                    onUrgencyChange = requestsViewModel::onUrgencyChange,
                    onNotesChange = requestsViewModel::onNotesChange,
                    onSubmit = {
                        requestsViewModel.submitRequest {
                            notificationsViewModel.refresh()
                            navController.navigate(Routes.REQUESTS) {
                                popUpTo(Routes.CREATE_REQUEST) { inclusive = true }
                                launchSingleTop = true
                            }
                        }
                    },
                    onBack = { navController.popBackStack() },
                    onQuickFillPromptChange = requestsViewModel::onQuickFillPromptChange,
                    onExtractWithJyoti = requestsViewModel::extractQuickFillWithJyoti
                )
            }

            composable(Routes.COMMUNITY) {
                CommunityScreen(
                    uiState = communityState,
                    camps = camps,
                    campaigns = campaigns,
                    onTabSelected = communityViewModel::selectTab,
                    onLocationQueryChange = communityViewModel::onLocationQueryChange,
                    onRegisterCamp = communityViewModel::registerForCamp,
                    onCancelCamp = communityViewModel::cancelCampRegistration,
                    onToggleCampReminder = communityViewModel::toggleCampReminder,
                    onJoinCampaign = communityViewModel::joinCampaign,
                    onOpenDonorHub = { navController.navigate(Routes.DONOR_HUB) },
                    onBack = { navController.popBackStack() },
                    onScrollChanged = { isFabCollapsed = it },
                    initiatives = ecosystemInitiatives,
                    onToggleRuralOnly = communityViewModel::toggleRuralOnly,
                    onVolunteerForInitiative = communityViewModel::volunteerForInitiative,
                    onLeaveInitiativeVolunteer = communityViewModel::leaveInitiativeVolunteer
                )
            }

            composable(Routes.DONOR_HUB) {
                DonorNetworkScreen(
                    stats = donorStats,
                    history = donationHistory,
                    formState = donorFormState,
                    onDonationDateChange = donorNetworkViewModel::onDonationDateChange,
                    onOrganizationNameChange = donorNetworkViewModel::onOrganizationNameChange,
                    onCityChange = donorNetworkViewModel::onCityChange,
                    onBloodGroupChange = donorNetworkViewModel::onBloodGroupChange,
                    onUnitsChange = donorNetworkViewModel::onUnitsChange,
                    onCampNameChange = donorNetworkViewModel::onCampNameChange,
                    onNotesChange = donorNetworkViewModel::onNotesChange,
                    onLogDonation = donorNetworkViewModel::logDonation,
                    onSetDonationReminder = donorNetworkViewModel::scheduleDonationReminder,
                    onBack = { navController.popBackStack() },
                    donorName = profileState.fullName
                )
            }

            composable(Routes.NOTIFICATIONS) {
                NotificationsScreen(
                    notifications = notifications,
                    selectedCategory = selectedNotificationCategory,
                    onSelectCategory = notificationsViewModel::selectCategory,
                    onNotificationClick = { notification ->
                        notificationsViewModel.markAsRead(notification.id)
                        notification.relatedRequestId?.let(openRequestDetail)
                    },
                    onMarkAllRead = notificationsViewModel::markAllAsRead,
                    onOpenPreferences = { navController.navigate(Routes.NOTIFICATION_PREFERENCES) },
                    onBack = { navController.popBackStack() },
                    onScrollChanged = { isFabCollapsed = it }
                )
            }

            composable(Routes.NOTIFICATION_PREFERENCES) {
                NotificationPreferencesScreen(
                    preferences = notificationPreferences,
                    onUpdatePreferences = notificationsViewModel::updatePreferences,
                    onBack = { navController.popBackStack() }
                )
            }

            composable(Routes.PROFILE) {
                ProfileScreen(
                    state = profileState,
                    onEditProfile = { navController.navigate(Routes.EDIT_PROFILE) },
                    onOpenSettings = { navController.navigate(Routes.SETTINGS) },
                    onOpenDonorHistory = { navController.navigate(Routes.DONOR_HUB) },
                    onOpenEcosystemPartners = { navController.navigate(Routes.ECOSYSTEM_PARTNERS) },
                    onLogout = onLogout,
                    onBack = { navController.popBackStack() },
                    onScrollChanged = { isFabCollapsed = it }
                )
            }

            composable(Routes.EDIT_PROFILE) {
                EditProfileScreen(
                    state = profileState,
                    onFullNameChange = profileViewModel::onFullNameChange,
                    onPhoneChange = profileViewModel::onPhoneChange,
                    onCityChange = profileViewModel::onCityChange,
                    onStateChange = profileViewModel::onStateChange,
                    onAddressChange = profileViewModel::onAddressChange,
                    onBloodGroupChange = profileViewModel::onBloodGroupChange,
                    onAvailableToggle = profileViewModel::onAvailableToggle,
                    onLastDonationDateChange = profileViewModel::onLastDonationDateChange,
                    onMedicalNotesChange = profileViewModel::onMedicalNotesChange,
                    onSaveProfile = profileViewModel::saveProfile,
                    onSaveDonorInfo = profileViewModel::saveDonorRegistration,
                    onBack = { navController.popBackStack() },
                    ecosystemPreferences = ecosystemPreferences,
                    onRuralModeToggle = ecosystemViewModel::updateRuralLowBandwidthMode,
                    onHighContrastToggle = ecosystemViewModel::updateHighContrastAccessibility,
                    onPreferredLanguageChange = { lang ->
                        ecosystemViewModel.updatePreferredLanguage(lang)
                        jyotiViewModel.onLanguageSelected(lang)
                    }
                )
            }

            composable(Routes.SETTINGS) {
                SettingsScreen(
                    preferences = ecosystemPreferences,
                    onThemeModeSelected = ecosystemViewModel::updateThemeMode,
                    onLanguageSelected = { lang ->
                        ecosystemViewModel.updatePreferredLanguage(lang)
                        if (ecosystemPreferences.defaultJyotiLanguage == null) {
                            jyotiViewModel.onLanguageSelected(lang)
                        }
                    },
                    onDefaultJyotiLanguageSelected = { lang ->
                        ecosystemViewModel.updateDefaultJyotiLanguage(lang)
                        jyotiViewModel.onLanguageSelected(lang ?: ecosystemPreferences.preferredLanguage)
                    },
                    onRuralModeToggle = ecosystemViewModel::updateRuralLowBandwidthMode,
                    onHighContrastToggle = ecosystemViewModel::updateHighContrastAccessibility,
                    onOpenNotificationPreferences = { navController.navigate(Routes.NOTIFICATION_PREFERENCES) },
                    onBack = { navController.popBackStack() }
                )
            }

            composable(Routes.ECOSYSTEM_PARTNERS) {
                EcosystemPartnersScreen(
                    uiState = ecosystemState,
                    partners = ecosystemPartners,
                    feedbackList = ecosystemFeedback,
                    onCategorySelected = ecosystemViewModel::selectCategory,
                    onRegionQueryChange = ecosystemViewModel::onRegionQueryChange,
                    onToggleRuralOnly = ecosystemViewModel::toggleRuralOnly,
                    onFeedbackTargetTypeChange = { type ->
                        ecosystemViewModel.setFeedbackTarget(type, type.name.lowercase(), type.displayName)
                    },
                    onFeedbackRatingChange = ecosystemViewModel::onFeedbackRatingChange,
                    onFeedbackCommentChange = ecosystemViewModel::onFeedbackCommentChange,
                    onSubmitFeedback = ecosystemViewModel::submitFeedback,
                    onBack = { navController.popBackStack() }
                )
            }

            composable(Routes.JYOTI) {
                JyotiScreen(
                    state = jyotiState,
                    onBack = { navController.popBackStack() },
                    onLanguageSelected = jyotiViewModel::onLanguageSelected,
                    onInputChange = jyotiViewModel::onInputChange,
                    onSendMessage = jyotiViewModel::sendMessage,
                    onQuickPromptClick = jyotiViewModel::sendQuickPrompt,
                    onClearChat = jyotiViewModel::clearConversation,
                    onSelectConversation = jyotiViewModel::selectConversation,
                    onDeleteConversation = jyotiViewModel::deleteConversation,
                    onRefreshConversations = jyotiViewModel::refreshConversations,
                    voiceState = jyotiVoiceState,
                    onOpenVoiceChat = jyotiViewModel::openVoiceSession,
                    onCloseVoiceChat = jyotiViewModel::closeVoiceSession,
                    onVoicePhaseChange = jyotiViewModel::setVoicePhase,
                    onVoiceLiveTranscript = jyotiViewModel::updateVoiceLiveTranscript,
                    onVoiceError = jyotiViewModel::setVoiceError,
                    onSendVoiceTranscript = jyotiViewModel::sendVoiceTranscript,
                    onNavigate = { target ->
                        when (target) {
                            is JyotiNavigationTarget.Search -> {
                                searchViewModel.applyFilters(target.bloodGroup, target.locationQuery)
                                navController.navigateToTopLevelTab(Routes.SEARCH)
                            }
                            is JyotiNavigationTarget.CreateRequest -> {
                                target.prefill?.let { requestsViewModel.prefillFromExtracted(it) }
                                navController.navigate(Routes.CREATE_REQUEST)
                            }
                            is JyotiNavigationTarget.Community -> {
                                communityViewModel.selectTab(CommunityTab.CAMPS)
                                if (target.cityQuery.isNotBlank()) {
                                    communityViewModel.onLocationQueryChange(target.cityQuery)
                                }
                                navController.navigateToTopLevelTab(Routes.COMMUNITY)
                            }
                            JyotiNavigationTarget.DonorHub -> navController.navigate(Routes.DONOR_HUB)
                            JyotiNavigationTarget.Requests -> navController.navigate(Routes.REQUESTS)
                            JyotiNavigationTarget.Notifications -> navController.navigate(Routes.NOTIFICATIONS)
                            JyotiNavigationTarget.Profile -> navController.navigate(Routes.PROFILE)
                        }
                    }
                )
            }
        }
    }
}

private fun NavHostController.navigateToTopLevelTab(route: String) {
    if (route == Routes.HOME) {
        if (!popBackStack(Routes.HOME, inclusive = false)) {
            navigate(Routes.HOME) { launchSingleTop = true }
        }
        return
    }
    navigate(route) {
        popUpTo(graph.findStartDestination().id) {
            saveState = true
        }
        launchSingleTop = true
        restoreState = true
    }
}
