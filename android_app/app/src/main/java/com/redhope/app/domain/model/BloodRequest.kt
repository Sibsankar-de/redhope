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

enum class DonorResponseStatus(
    val displayName: String,
    val apiValue: String
) {
    ACCEPTED("Accepted", "ACCEPTED"),
    COMPLETED("Completed", "COMPLETED"),
    DECLINED("Declined", "DECLINED");

    companion object {
        fun fromApiValue(value: String): DonorResponseStatus =
            entries.firstOrNull { it.apiValue.equals(value, ignoreCase = true) } ?: ACCEPTED
    }
}

/** Whether nearby blood banks held enough compatible stock when the request was dispatched. */
enum class InventoryMatch(val displayName: String) {
    PENDING("Checking blood banks"),
    AVAILABLE("Stock available nearby"),
    PARTIAL("Partial stock nearby"),
    UNAVAILABLE("No stock nearby");

    companion object {
        fun fromApiValue(value: String?): InventoryMatch =
            entries.firstOrNull { it.name.equals(value, ignoreCase = true) } ?: PENDING
    }
}

enum class ResponderType(val displayName: String) {
    DONOR("Donor"),
    ORGANIZATION("Organization")
}

data class RequestResponder(
    val id: String,
    val responderName: String,
    val responderType: ResponderType,
    val status: DonorResponseStatus,
    val unitsCommitted: Int,
    val message: String,
    val contactPhone: String,
    val respondedAtLabel: String
)

data class RequestProgressUpdate(
    val id: String,
    val title: String,
    val description: String,
    val timestampLabel: String,
    val authorName: String,
    val status: RequestStatus
)

enum class RequestFlagReason(val displayName: String) {
    SUSPICIOUS_DETAILS("Suspicious Details"),
    DUPLICATE_REQUEST("Duplicate Request"),
    ALREADY_FULFILLED("Already Fulfilled"),
    INCORRECT_CONTACT("Incorrect Contact")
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
    val matchedOrganizationName: String? = null,
    val unitsFulfilled: Int = 0,
    val distanceKm: Double? = null,
    val responders: List<RequestResponder> = emptyList(),
    val progressUpdates: List<RequestProgressUpdate> = emptyList(),
    val myDonorResponse: DonorResponseStatus? = null,
    val isVerifiedRequest: Boolean = false,
    val verificationLabel: String = "Community Submitted",
    val reportCount: Int = 0,
    val isFlaggedByMe: Boolean = false,
    val inventoryMatch: InventoryMatch = InventoryMatch.PENDING
) {
    val fulfillmentProgress: Float
        get() = if (unitsNeeded <= 0) 0f else (unitsFulfilled.toFloat() / unitsNeeded).coerceIn(0f, 1f)
}

object ShareableRequestFormatter {
    fun format(request: BloodRequest): String = buildString {
        appendLine("URGENT BLOOD REQUEST (${request.urgency.displayName})")
        appendLine("Blood Group: ${request.bloodGroup.label}")
        appendLine("Units Needed: ${request.unitsNeeded} (${request.unitsFulfilled} fulfilled)")
        appendLine("Patient: ${request.patientName}")
        if (request.hospitalName.isNotBlank()) {
            appendLine("Hospital: ${request.hospitalName}")
        }
        appendLine("Location: ${request.address}, ${request.city}, ${request.state}")
        appendLine("Contact: ${request.contactPhone}")
        if (request.notes.isNotBlank()) {
            appendLine("Notes: ${request.notes}")
        }
        append("Shared via RedHope")
    }
}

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
