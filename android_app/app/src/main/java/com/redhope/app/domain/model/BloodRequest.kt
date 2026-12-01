package com.redhope.app.domain.model

enum class RequestUrgency(
    val displayName: String,
    val apiValue: String
) {
    CRITICAL("Critical", "CRITICAL"),
    HIGH("High", "HIGH"),
    NORMAL("Normal", "NORMAL");

    companion object {
        fun fromApiValue(value: String): RequestUrgency =
            entries.firstOrNull { it.apiValue.equals(value, ignoreCase = true) } ?: HIGH
    }
}

enum class RequestStatus(
    val displayName: String,
    val apiValue: String
) {
    OPEN("Open", "OPEN"),
    ACCEPTED("Accepted", "ACCEPTED"),
    PARTIALLY_FULFILLED("Partial", "PARTIALLY_FULFILLED"),
    FULFILLED("Fulfilled", "FULFILLED"),
    CANCELLED("Cancelled", "CANCELLED");

    companion object {
        fun fromApiValue(value: String): RequestStatus =
            entries.firstOrNull { it.apiValue.equals(value, ignoreCase = true) } ?: OPEN
    }
}

data class BloodRequest(
    val id: String,
    val patientName: String,
    val bloodGroup: BloodGroup,
    val unitsNeeded: Int,
    val hospitalName: String,
    val address: String,
    val city: String,
    val state: String,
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
    val address: String,
    val city: String,
    val state: String,
    val contactPhone: String,
    val urgency: RequestUrgency,
    val notes: String,
    val targetOrganizationId: String? = null
)
