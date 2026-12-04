package com.redhope.app.domain.model

enum class JyotiLanguage(
    val code: String,
    val displayName: String,
    val nativeName: String
) {
    ENGLISH("en", "English", "English"),
    HINDI("hi", "Hindi", "हिन्दी"),
    BENGALI("bn", "Bengali", "বাংলা"),
    TAMIL("ta", "Tamil", "தமிழ்"),
    TELUGU("te", "Telugu", "తెలుగు"),
    MARATHI("mr", "Marathi", "मराठी"),
    GUJARATI("gu", "Gujarati", "ગુજરાતી"),
    KANNADA("kn", "Kannada", "ಕನ್ನಡ"),
    MALAYALAM("ml", "Malayalam", "മലയാളം"),
    ODIA("or", "Odia", "ଓଡ଼ିଆ");

    companion object {
        fun fromCode(code: String): JyotiLanguage =
            entries.firstOrNull { it.code.equals(code, ignoreCase = true) } ?: ENGLISH
    }
}

enum class JyotiIntent {
    BLOOD_SEARCH,
    EMERGENCY_REQUEST,
    CAMP_DISCOVERY,
    ORGANIZATION_DISCOVERY,
    DONATION_FAQ,
    ELIGIBILITY_CHECK,
    BLOOD_COMPATIBILITY,
    PLATFORM_NAVIGATION,
    GENERAL_HELP
}

sealed interface JyotiNavigationTarget {
    data class Search(
        val bloodGroup: BloodGroup? = null,
        val locationQuery: String = ""
    ) : JyotiNavigationTarget

    data class CreateRequest(
        val prefill: ExtractedBloodRequest? = null
    ) : JyotiNavigationTarget

    data class Community(
        val cityQuery: String = ""
    ) : JyotiNavigationTarget

    data object DonorHub : JyotiNavigationTarget
    data object Requests : JyotiNavigationTarget
    data object Notifications : JyotiNavigationTarget
    data object Profile : JyotiNavigationTarget
}

data class ExtractedBloodRequest(
    val patientName: String = "",
    val bloodGroup: BloodGroup? = null,
    val unitsNeeded: Int = 1,
    val hospitalName: String = "",
    val address: String = "",
    val city: String = "",
    val state: String = "",
    val contactPhone: String = "",
    val urgency: RequestUrgency = RequestUrgency.HIGH,
    val notes: String = "",
    val confidenceSummary: String = ""
) {
    val hasUsefulFields: Boolean
        get() = bloodGroup != null ||
            city.isNotBlank() ||
            hospitalName.isNotBlank() ||
            patientName.isNotBlank() ||
            contactPhone.isNotBlank()
}

data class NaturalLanguageSearchQuery(
    val bloodGroup: BloodGroup? = null,
    val locationQuery: String = "",
    val urgency: RequestUrgency? = null,
    val rawQuery: String,
    val interpretationSummary: String
)

data class JyotiUserContext(
    val userName: String = "",
    val age: Int? = null,
    val gender: String? = null,
    val userCity: String = "",
    val userDistrict: String = "",
    val userState: String = "",
    val userBloodGroup: BloodGroup? = null,
    val isDonorAvailable: Boolean = false,
    val daysUntilEligible: Int = 0,
    val unreadNotificationsCount: Int = 0,
    val activeRequestsCount: Int = 0,
    val currentScreen: String = "search"
)

data class JyotiActionChip(
    val label: String,
    val target: JyotiNavigationTarget
)

data class JyotiVoiceReply(
    val message: JyotiMessage,
    val audioBytes: ByteArray? = null,
    val audioBase64: String? = null,
    val audioMimeType: String? = null
)

data class JyotiConversationSummary(
    val id: String,
    val title: String,
    val updatedAtLabel: String,
    val messageCount: Int = 0
)

data class CampRecommendation(
    val camp: DonationCamp,
    val reason: String,
    val matchScore: Int
)

data class ContextualInsight(
    val title: String,
    val message: String,
    val actionLabel: String,
    val target: JyotiNavigationTarget
)

enum class JyotiActionStatus {
    RUNNING,
    DONE,
    FAILED,
    NEEDS_CONFIRMATION;

    companion object {
        fun fromApiValue(value: String): JyotiActionStatus =
            entries.firstOrNull { it.name.equals(value, ignoreCase = true) } ?: RUNNING
    }
}

/** Something Jyoti did while answering, described in user-facing words. */
data class JyotiAgentAction(
    val id: String,
    val label: String,
    val status: JyotiActionStatus
)

data class JyotiMessage(
    val id: String,
    val isFromUser: Boolean,
    val text: String,
    val timestampLabel: String,
    val language: JyotiLanguage = JyotiLanguage.ENGLISH,
    val intent: JyotiIntent? = null,
    val extractedRequest: ExtractedBloodRequest? = null,
    val matchedOrganizations: List<Organization> = emptyList(),
    val recommendedCamps: List<CampRecommendation> = emptyList(),
    val actions: List<JyotiActionChip> = emptyList(),
    val isDisclaimerVisible: Boolean = false,
    val agentActions: List<JyotiAgentAction> = emptyList(),
    /** From the first action starting to the last one finishing; null while any is running. */
    val actionsDurationMillis: Long? = null,
    /** True while the reply is still being generated. */
    val isStreaming: Boolean = false
)
