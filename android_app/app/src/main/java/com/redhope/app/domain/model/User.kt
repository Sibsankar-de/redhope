package com.redhope.app.domain.model

data class DonorRegistration(
    val isRegistered: Boolean,
    val bloodGroup: BloodGroup,
    val isAvailable: Boolean,
    val lastDonationDate: String,
    val medicalNotes: String
)

data class UserProfile(
    val id: String,
    val fullName: String,
    val email: String,
    val phone: String,
    val city: String,
    val state: String,
    val address: String,
    val donorRegistration: DonorRegistration?
) {
    val isDonor: Boolean
        get() = donorRegistration?.isRegistered == true

    val bloodGroup: BloodGroup?
        get() = donorRegistration?.bloodGroup
}

data class UserActivityStats(
    val donationsCount: Int = 0,
    val unitsDonated: Int = 0,
    val requestsCreated: Int = 0,
    val requestsFulfilled: Int = 0,
    val donorResponsesCount: Int = 0,
    val campsRegistered: Int = 0,
    val campaignsJoined: Int = 0,
    val volunteerHours: Int = 0,
    val feedbackCount: Int = 0
)

data class RewardPointsItem(
    val label: String,
    val count: Int,
    val points: Int
)

data class UserRewardsSummary(
    val totalPoints: Int = 0,
    val tier: String = "Starter",
    val nextTier: String? = "Bronze Helper",
    val nextTierPoints: Int? = 100,
    val pointsToNextTier: Int = 100,
    val breakdown: List<RewardPointsItem> = emptyList()
)

data class UserActivityItem(
    val id: String,
    val type: String,
    val title: String,
    val subtitle: String,
    val pointsEarned: Int,
    val occurredAt: String
)

data class UserActivitySummary(
    val stats: UserActivityStats = UserActivityStats(),
    val rewards: UserRewardsSummary = UserRewardsSummary(),
    val recentActivities: List<UserActivityItem> = emptyList()
)
