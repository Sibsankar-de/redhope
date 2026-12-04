package com.redhope.app.domain.model

enum class PartnerCategory(val displayName: String) {
    BLOOD_BANK("Blood Bank"),
    HOSPITAL("Hospital"),
    NGO("NGO"),
    COMMUNITY_ORG("Community Org"),
    GOVT_HEALTH_PORTAL("Govt. Health Portal")
}

data class EcosystemPartner(
    val id: String,
    val name: String,
    val category: PartnerCategory,
    val city: String,
    val state: String,
    val regionCoverage: String,
    val verificationTier: VerificationTier,
    val isAuthorisedSource: Boolean,
    val isGovtIntegrated: Boolean,
    val isRuralReach: Boolean,
    val freshnessMinutesAgo: Int,
    val contactPhone: String,
    val integrationNotes: String
) {
    val freshnessLevel: DataFreshnessLevel
        get() = when {
            freshnessMinutesAgo <= 60 -> DataFreshnessLevel.LIVE
            freshnessMinutesAgo <= 360 -> DataFreshnessLevel.RECENT
            else -> DataFreshnessLevel.STALE
        }
}

enum class FeedbackTargetType(val displayName: String) {
    ORGANIZATION("Organization"),
    DONATION_CAMP("Donation Camp"),
    PLATFORM("Platform Reliability")
}

data class CommunityFeedback(
    val id: String,
    val targetType: FeedbackTargetType,
    val targetId: String,
    val targetName: String,
    val rating: Int,
    val comment: String,
    val submittedAtLabel: String
)

data class SubmitFeedbackInput(
    val targetType: FeedbackTargetType,
    val targetId: String,
    val targetName: String,
    val rating: Int,
    val comment: String
)

enum class ThemeMode(val storageValue: String) {
    SYSTEM("system"),
    LIGHT("light"),
    DARK("dark");

    companion object {
        fun fromStorageValue(value: String?): ThemeMode =
            entries.firstOrNull { it.storageValue.equals(value, ignoreCase = true) } ?: SYSTEM
    }
}

data class EcosystemPreferences(
    val ruralLowBandwidthMode: Boolean = false,
    val highContrastAccessibility: Boolean = false,
    val preferredLanguage: JyotiLanguage = JyotiLanguage.ENGLISH,
    val defaultJyotiLanguage: JyotiLanguage? = null,
    val themeMode: ThemeMode = ThemeMode.SYSTEM
) {
    val effectiveJyotiLanguage: JyotiLanguage
        get() = defaultJyotiLanguage ?: preferredLanguage
}
