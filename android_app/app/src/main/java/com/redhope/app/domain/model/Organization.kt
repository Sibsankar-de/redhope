package com.redhope.app.domain.model

enum class OrganizationType(
    val displayName: String,
    val apiValue: String
) {
    BLOOD_BANK("Blood Bank", "BLOOD_BANK"),
    HOSPITAL("Hospital", "HOSPITAL"),
    NGO("NGO", "NGO"),
    CLINIC("Clinic", "CLINIC"),
    OTHER("Other", "OTHER");

    companion object {
        fun fromApiValue(value: String): OrganizationType =
            entries.firstOrNull { it.apiValue.equals(value, ignoreCase = true) } ?: OTHER
    }
}

enum class AvailabilityLevel(
    val displayName: String,
    val apiValue: String
) {
    AVAILABLE("Available", "AVAILABLE"),
    LOW("Low Stock", "LOW"),
    CRITICAL("Critical", "CRITICAL"),
    OUT_OF_STOCK("Out of Stock", "OUT_OF_STOCK");

    companion object {
        fun fromApiValue(value: String): AvailabilityLevel =
            entries.firstOrNull { it.apiValue.equals(value, ignoreCase = true) } ?: OUT_OF_STOCK
    }
}

enum class VerificationTier(
    val displayName: String,
    val apiValue: String
) {
    GOVT_AUTHORISED("Govt. Authorised", "GOVT_AUTHORISED"),
    VERIFIED_PARTNER("Verified Partner", "VERIFIED_PARTNER"),
    COMMUNITY_VERIFIED("Community Verified", "COMMUNITY_VERIFIED"),
    PENDING("Pending Review", "PENDING");

    companion object {
        fun fromApiValue(value: String): VerificationTier =
            entries.firstOrNull { it.apiValue.equals(value, ignoreCase = true) } ?: VERIFIED_PARTNER
    }
}

enum class DataFreshnessLevel(val displayName: String) {
    LIVE("Live Stock"),
    RECENT("Recent"),
    STALE("Check Stock")
}

data class BloodAvailability(
    val bloodGroup: BloodGroup,
    val unitsAvailable: Int,
    val level: AvailabilityLevel
)

data class Organization(
    val id: String,
    val name: String,
    val type: OrganizationType,
    val address: String,
    val city: String,
    val state: String,
    val distanceKm: Double?,
    val phone: String,
    val email: String,
    val operatingHours: String,
    val isVerified: Boolean,
    val updatedAtLabel: String,
    val inventory: List<BloodAvailability>,
    val verificationTier: VerificationTier = if (isVerified) VerificationTier.VERIFIED_PARTNER else VerificationTier.PENDING,
    val freshnessMinutesAgo: Int = 15,
    val isRuralAccessible: Boolean = false,
    val communityRating: Double? = null,
    val feedbackCount: Int = 0
) {
    val freshnessLevel: DataFreshnessLevel
        get() = when {
            freshnessMinutesAgo <= 60 -> DataFreshnessLevel.LIVE
            freshnessMinutesAgo <= 360 -> DataFreshnessLevel.RECENT
            else -> DataFreshnessLevel.STALE
        }

    fun availabilityFor(bloodGroup: BloodGroup): BloodAvailability? =
        inventory.firstOrNull { it.bloodGroup == bloodGroup }

    fun availableGroupsCount(): Int =
        inventory.count { it.level != AvailabilityLevel.OUT_OF_STOCK && it.unitsAvailable > 0 }
}
