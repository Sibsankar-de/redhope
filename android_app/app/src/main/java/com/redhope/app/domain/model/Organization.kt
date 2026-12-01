package com.redhope.app.domain.model

enum class OrganizationType(val displayName: String) {
    BLOOD_BANK("Blood Bank"),
    HOSPITAL("Hospital"),
    NGO("NGO")
}

enum class AvailabilityLevel(val displayName: String) {
    AVAILABLE("Available"),
    LOW("Low Stock"),
    OUT_OF_STOCK("Out of Stock")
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
    val distanceKm: Double,
    val phone: String,
    val email: String,
    val operatingHours: String,
    val isVerified: Boolean,
    val updatedAtLabel: String,
    val inventory: List<BloodAvailability>
) {
    fun availabilityFor(bloodGroup: BloodGroup): BloodAvailability? =
        inventory.firstOrNull { it.bloodGroup == bloodGroup }

    fun availableGroupsCount(): Int =
        inventory.count { it.level != AvailabilityLevel.OUT_OF_STOCK }
}
