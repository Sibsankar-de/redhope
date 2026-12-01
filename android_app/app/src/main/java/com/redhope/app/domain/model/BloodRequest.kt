package com.redhope.app.domain.model

enum class RequestUrgency(val displayName: String) {
    CRITICAL("Critical"),
    HIGH("High"),
    STANDARD("Standard")
}

enum class RequestStatus(val displayName: String) {
    SUBMITTED("Submitted"),
    SEARCHING("Searching"),
    MATCHED("Matched"),
    FULFILLED("Fulfilled"),
    CANCELLED("Cancelled")
}

data class BloodRequest(
    val id: String,
    val patientName: String,
    val bloodGroup: BloodGroup,
    val unitsNeeded: Int,
    val hospitalName: String,
    val city: String,
    val contactPhone: String,
    val urgency: RequestUrgency,
    val notes: String,
    val status: RequestStatus,
    val createdAtLabel: String,
    val matchedOrganizationName: String? = null
)

data class CreateBloodRequestInput(
    val patientName: String,
    val bloodGroup: BloodGroup,
    val unitsNeeded: Int,
    val hospitalName: String,
    val city: String,
    val contactPhone: String,
    val urgency: RequestUrgency,
    val notes: String
)
