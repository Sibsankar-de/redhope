package com.redhope.app.ui.navigation

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Bloodtype
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FloatingActionButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.redhope.app.di.AppContainer
import com.redhope.app.domain.model.FeedbackTargetType
import com.redhope.app.domain.model.JyotiNavigationTarget
import com.redhope.app.ui.components.RedHopeDivider
import com.redhope.app.ui.feature.auth.AuthViewModel
import com.redhope.app.ui.feature.auth.LoginScreen
import com.redhope.app.ui.feature.auth.RegisterScreen
import com.redhope.app.ui.feature.community.CommunityScreen
import com.redhope.app.ui.feature.community.CommunityTab
import com.redhope.app.ui.feature.community.CommunityViewModel
import com.redhope.app.ui.feature.donor.DonorNetworkScreen
import com.redhope.app.ui.feature.donor.DonorNetworkViewModel
import com.redhope.app.ui.feature.ecosystem.EcosystemPartnersScreen
import com.redhope.app.ui.feature.ecosystem.EcosystemViewModel
import com.redhope.app.ui.feature.jyoti.JyotiScreen
import com.redhope.app.ui.feature.jyoti.JyotiViewModel
import com.redhope.app.ui.feature.notifications.NotificationPreferencesScreen
import com.redhope.app.ui.feature.notifications.NotificationsScreen
import com.redhope.app.ui.feature.notifications.NotificationsViewModel
import com.redhope.app.ui.feature.profile.ProfileScreen
import com.redhope.app.ui.feature.profile.ProfileViewModel
import com.redhope.app.ui.feature.requests.CreateRequestScreen
import com.redhope.app.ui.feature.requests.RequestDetailScreen
import com.redhope.app.ui.feature.requests.RequestsScreen
import com.redhope.app.ui.feature.requests.RequestsViewModel
import com.redhope.app.ui.feature.search.OrganizationDetailScreen
import com.redhope.app.ui.feature.search.SearchScreen
import com.redhope.app.ui.feature.search.SearchViewModel
import com.redhope.app.ui.theme.RedHopeShapes

private object Routes {
    const val LOGIN = "login"
    const val REGISTER = "register"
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
    const val JYOTI = "jyoti"
    const val ECOSYSTEM_PARTNERS = "ecosystem_partners"
}

private enum class TopLevelTab(
    val route: String,
    val label: String,
    val icon: ImageVector
) {
    SEARCH(Routes.SEARCH, "Search", Icons.Outlined.Search),
    REQUESTS(Routes.REQUESTS, "Requests", Icons.Outlined.Bloodtype),
    COMMUNITY(Routes.COMMUNITY, "Community", Icons.Outlined.Groups),
    ALERTS(Routes.NOTIFICATIONS, "Alerts", Icons.Outlined.Notifications),
    PROFILE(Routes.PROFILE, "Profile", Icons.Outlined.Person)
}

@Composable
fun RedHopeApp(
    container: AppContainer,
    modifier: Modifier = Modifier
) {
    val authViewModel = remember(container) { AuthViewModel(container.authRepository) }
    val currentUser by authViewModel.currentUser.collectAsState()

    if (currentUser == null) {
        val navController = rememberNavController()
        val loginState by authViewModel.loginState.collectAsState()
        val registerState by authViewModel.registerState.collectAsState()

        Scaffold(
            modifier = modifier.fillMaxSize(),
            containerColor = MaterialTheme.colorScheme.background
        ) { innerPadding ->
            NavHost(
                navController = navController,
                startDestination = Routes.LOGIN,
                modifier = Modifier.padding(innerPadding)
            ) {
                composable(Routes.LOGIN) {
                    LoginScreen(
                        state = loginState,
                        onEmailChange = authViewModel::onLoginEmailChange,
                        onPasswordChange = authViewModel::onLoginPasswordChange,
                        onSubmit = authViewModel::submitLogin,
                        onNavigateToRegister = { navController.navigate(Routes.REGISTER) }
                    )
                }
                composable(Routes.REGISTER) {
                    RegisterScreen(
                        state = registerState,
                        onNameChange = authViewModel::onRegisterNameChange,
                        onEmailChange = authViewModel::onRegisterEmailChange,
                        onPhoneChange = authViewModel::onRegisterPhoneChange,
                        onCityChange = authViewModel::onRegisterCityChange,
                        onStateChange = authViewModel::onRegisterStateChange,
                        onBloodGroupChange = authViewModel::onRegisterBloodGroupChange,
                        onPasswordChange = authViewModel::onRegisterPasswordChange,
                        onSubmit = authViewModel::submitRegister,
                        onNavigateToLogin = { navController.popBackStack() }
                    )
                }
            }
        }
    } else {
        AuthenticatedShell(
            container = container,
            onLogout = authViewModel::logout,
            modifier = modifier
        )
    }
}

@Composable
private fun AuthenticatedShell(
    container: AppContainer,
    onLogout: () -> Unit,
    modifier: Modifier = Modifier
) {
    val navController = rememberNavController()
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
    val ecosystemState by ecosystemViewModel.uiState.collectAsState()
    val ecosystemPartners by ecosystemViewModel.partners.collectAsState()
    val ecosystemInitiatives by ecosystemViewModel.initiatives.collectAsState()
    val ecosystemFeedback by ecosystemViewModel.feedbackList.collectAsState()
    val ecosystemPreferences by ecosystemViewModel.preferences.collectAsState()

    val unreadCount = notifications.count { !it.isRead }
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route
    val showBottomBar = currentRoute in TopLevelTab.entries.map { it.route }

    Scaffold(
        modifier = modifier.fillMaxSize(),
        containerColor = MaterialTheme.colorScheme.background,
        floatingActionButton = {
            if (showBottomBar) {
                ExtendedFloatingActionButton(
                    onClick = {
                        jyotiViewModel.setCurrentScreen(currentRoute ?: Routes.SEARCH)
                        navController.navigate(Routes.JYOTI)
                    },
                    shape = RedHopeShapes.medium,
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                    elevation = FloatingActionButtonDefaults.elevation(
                        defaultElevation = 0.dp,
                        pressedElevation = 0.dp,
                        focusedElevation = 0.dp,
                        hoveredElevation = 0.dp
                    ),
                    icon = {
                        Icon(
                            imageVector = Icons.Outlined.AutoAwesome,
                            contentDescription = "Ask Jyoti"
                        )
                    },
                    text = {
                        Text(
                            text = "Ask Jyoti",
                            style = MaterialTheme.typography.labelLarge
                        )
                    }
                )
            }
        },
        bottomBar = {
            if (showBottomBar) {
                Column {
                    RedHopeDivider()
                    NavigationBar(
                        containerColor = MaterialTheme.colorScheme.surface,
                        tonalElevation = 0.dp
                    ) {
                        TopLevelTab.entries.forEach { tab ->
                            val selected = currentRoute == tab.route
                            NavigationBarItem(
                                selected = selected,
                                onClick = {
                                    navController.navigate(tab.route) {
                                        popUpTo(navController.graph.findStartDestination().id) {
                                            saveState = true
                                        }
                                        launchSingleTop = true
                                        restoreState = true
                                    }
                                },
                                icon = {
                                    if (tab == TopLevelTab.ALERTS && unreadCount > 0) {
                                        BadgedBox(
                                            badge = {
                                                Badge {
                                                    Text(text = unreadCount.toString())
                                                }
                                            }
                                        ) {
                                            Icon(imageVector = tab.icon, contentDescription = tab.label)
                                        }
                                    } else {
                                        Icon(imageVector = tab.icon, contentDescription = tab.label)
                                    }
                                },
                                label = {
                                    Text(
                                        text = tab.label,
                                        style = MaterialTheme.typography.labelSmall
                                    )
                                }
                            )
                        }
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = Routes.SEARCH,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable(Routes.SEARCH) {
                SearchScreen(
                    state = searchState,
                    onBloodGroupSelected = searchViewModel::onBloodGroupSelected,
                    onLocationQueryChange = searchViewModel::onLocationQueryChange,
                    onClearFilters = searchViewModel::clearFilters,
                    onRefresh = searchViewModel::refreshSearch,
                    onOrganizationClick = { orgId ->
                        searchViewModel.openOrganization(orgId)
                        navController.navigate(Routes.ORGANIZATION_DETAIL)
                    },
                    onNaturalLanguageQueryChange = searchViewModel::onNaturalLanguageQueryChange,
                    onApplyNaturalLanguageSearch = searchViewModel::applyNaturalLanguageSearch,
                    onOpenEcosystemPartners = { navController.navigate(Routes.ECOSYSTEM_PARTNERS) }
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
                    filterState = requestsFilterState,
                    errorMessage = requestsError,
                    onTabSelected = requestsViewModel::selectTab,
                    onNearbyBloodGroupSelected = requestsViewModel::onNearbyBloodGroupSelected,
                    onNearbyLocationQueryChange = requestsViewModel::onNearbyLocationQueryChange,
                    onClearNearbyFilters = requestsViewModel::clearNearbyFilters,
                    onRefreshClick = {
                        requestsViewModel.refreshRequests()
                        requestsViewModel.refreshNearbyRequests()
                    },
                    onCreateNewClick = { navController.navigate(Routes.CREATE_REQUEST) },
                    onOpenRequestDetail = { requestId ->
                        requestsViewModel.openRequestDetail(requestId)
                        navController.navigate(Routes.REQUEST_DETAIL)
                    },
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
                        if (notification.relatedRequestId != null) {
                            navController.navigate(Routes.REQUESTS) {
                                popUpTo(navController.graph.findStartDestination().id) {
                                    saveState = true
                                }
                                launchSingleTop = true
                                restoreState = true
                            }
                        }
                    },
                    onMarkAllRead = notificationsViewModel::markAllAsRead,
                    onOpenPreferences = { navController.navigate(Routes.NOTIFICATION_PREFERENCES) }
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
                    onOpenDonorHistory = { navController.navigate(Routes.DONOR_HUB) },
                    onLogout = onLogout,
                    ecosystemPreferences = ecosystemPreferences,
                    onRuralModeToggle = ecosystemViewModel::updateRuralLowBandwidthMode,
                    onHighContrastToggle = ecosystemViewModel::updateHighContrastAccessibility,
                    onPreferredLanguageChange = { lang ->
                        ecosystemViewModel.updatePreferredLanguage(lang)
                        jyotiViewModel.onLanguageSelected(lang)
                    },
                    onOpenEcosystemPartners = { navController.navigate(Routes.ECOSYSTEM_PARTNERS) }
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
                    onNavigate = { target ->
                        when (target) {
                            is JyotiNavigationTarget.Search -> {
                                searchViewModel.applyFilters(target.bloodGroup, target.locationQuery)
                                navController.navigate(Routes.SEARCH) {
                                    popUpTo(navController.graph.findStartDestination().id) {
                                        saveState = true
                                    }
                                    launchSingleTop = true
                                    restoreState = true
                                }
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
                                navController.navigate(Routes.COMMUNITY) {
                                    popUpTo(navController.graph.findStartDestination().id) {
                                        saveState = true
                                    }
                                    launchSingleTop = true
                                    restoreState = true
                                }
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
