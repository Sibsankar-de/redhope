package com.redhope.app.data.local

import android.content.Context
import android.content.SharedPreferences
import com.redhope.app.domain.model.AppNotification
import com.redhope.app.domain.model.BloodGroup
import com.redhope.app.domain.model.BloodRequest
import com.redhope.app.domain.model.CampaignCategory
import com.redhope.app.domain.model.CommunityCampaign
import com.redhope.app.domain.model.DonationCamp
import com.redhope.app.domain.model.DonationRecord
import com.redhope.app.domain.model.DonorResponseStatus
import com.redhope.app.domain.model.NotificationCategory
import com.redhope.app.domain.model.NotificationPreferences
import com.redhope.app.domain.model.RequestProgressUpdate
import com.redhope.app.domain.model.RequestResponder
import com.redhope.app.domain.model.RequestStatus
import com.redhope.app.domain.model.RequestUrgency
import com.redhope.app.domain.model.ResponderType
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class LocalPhase2Store(context: Context) {

    private val prefs: SharedPreferences =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private val json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
    }

    fun loadNearbyRequests(): List<BloodRequest> {
        val raw = prefs.getString(KEY_NEARBY_REQUESTS, null)
        if (raw.isNullOrBlank()) {
            val seeded = defaultNearbyRequests()
            saveNearbyRequests(seeded)
            return seeded
        }
        return runCatching {
            json.decodeFromString<List<StoredBloodRequest>>(raw).map { it.toDomain() }
        }.getOrElse { defaultNearbyRequests() }
    }

    fun saveNearbyRequests(items: List<BloodRequest>) {
        prefs.edit().putString(
            KEY_NEARBY_REQUESTS,
            json.encodeToString(items.map { it.toStored() })
        ).apply()
    }

    fun loadDonationHistory(): List<DonationRecord> {
        val raw = prefs.getString(KEY_DONATION_HISTORY, null)
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            json.decodeFromString<List<StoredDonationRecord>>(raw).map { it.toDomain() }
        }.getOrElse { emptyList() }
    }

    fun saveDonationHistory(items: List<DonationRecord>) {
        prefs.edit().putString(
            KEY_DONATION_HISTORY,
            json.encodeToString(items.map { it.toStored() })
        ).apply()
    }

    fun loadCamps(): List<DonationCamp> {
        val raw = prefs.getString(KEY_CAMPS, null)
        if (raw.isNullOrBlank()) {
            val seeded = defaultCamps()
            saveCamps(seeded)
            return seeded
        }
        return runCatching {
            json.decodeFromString<List<StoredDonationCamp>>(raw).map { it.toDomain() }
        }.getOrElse { defaultCamps() }
    }

    fun saveCamps(items: List<DonationCamp>) {
        prefs.edit().putString(
            KEY_CAMPS,
            json.encodeToString(items.map { it.toStored() })
        ).apply()
    }

    fun loadCampaigns(): List<CommunityCampaign> {
        val raw = prefs.getString(KEY_CAMPAIGNS, null)
        if (raw.isNullOrBlank()) {
            val seeded = defaultCampaigns()
            saveCampaigns(seeded)
            return seeded
        }
        return runCatching {
            json.decodeFromString<List<StoredCampaign>>(raw).map { it.toDomain() }
        }.getOrElse { defaultCampaigns() }
    }

    fun saveCampaigns(items: List<CommunityCampaign>) {
        prefs.edit().putString(
            KEY_CAMPAIGNS,
            json.encodeToString(items.map { it.toStored() })
        ).apply()
    }

    fun loadNotificationPreferences(): NotificationPreferences {
        val raw = prefs.getString(KEY_NOTIFICATION_PREFS, null) ?: return NotificationPreferences()
        return runCatching {
            json.decodeFromString<StoredNotificationPreferences>(raw).toDomain()
        }.getOrElse { NotificationPreferences() }
    }

    fun saveNotificationPreferences(preferences: NotificationPreferences) {
        prefs.edit().putString(
            KEY_NOTIFICATION_PREFS,
            json.encodeToString(preferences.toStored())
        ).apply()
    }

    fun loadLocalNotifications(): List<AppNotification> {
        val raw = prefs.getString(KEY_LOCAL_NOTIFICATIONS, null) ?: return emptyList()
        return runCatching {
            json.decodeFromString<List<StoredNotification>>(raw).map { it.toDomain() }
        }.getOrElse { emptyList() }
    }

    fun saveLocalNotifications(items: List<AppNotification>) {
        prefs.edit().putString(
            KEY_LOCAL_NOTIFICATIONS,
            json.encodeToString(items.map { it.toStored() })
        ).apply()
    }

    private fun defaultNearbyRequests(): List<BloodRequest> = listOf(
        BloodRequest(
            id = "nearby-req-1",
            patientName = "Rohan Kulkarni",
            bloodGroup = BloodGroup.O_NEGATIVE,
            unitsNeeded = 3,
            hospitalName = "St. John's Medical Centre",
            address = "Sarjapur Road, Koramangala",
            city = "Bengaluru",
            state = "Karnataka",
            contactPhone = "+91 98450 22110",
            urgency = RequestUrgency.CRITICAL,
            notes = "Urgent trauma surgery requirement.",
            status = RequestStatus.PARTIALLY_FULFILLED,
            createdAtLabel = "2026-12-02",
            matchedOrganizationName = "Central RedHope Blood Bank",
            unitsFulfilled = 1,
            distanceKm = 3.2,
            responders = listOf(
                RequestResponder(
                    id = "resp-1",
                    responderName = "Central RedHope Blood Bank",
                    responderType = ResponderType.ORGANIZATION,
                    status = DonorResponseStatus.ACCEPTED,
                    unitsCommitted = 1,
                    message = "1 unit reserved for cross-match.",
                    contactPhone = "+91 80 2206 5000",
                    respondedAtLabel = "15m ago"
                )
            ),
            progressUpdates = listOf(
                RequestProgressUpdate(
                    id = "upd-1",
                    title = "Request Dispatched",
                    description = "Sent to 4 verified blood banks and 12 O- donors within 10 km.",
                    timestampLabel = "40m ago",
                    authorName = "RedHope Coordinator",
                    status = RequestStatus.OPEN
                ),
                RequestProgressUpdate(
                    id = "upd-2",
                    title = "1 Unit Reserved",
                    description = "Central RedHope Blood Bank reserved 1 O- unit.",
                    timestampLabel = "15m ago",
                    authorName = "Central RedHope Blood Bank",
                    status = RequestStatus.PARTIALLY_FULFILLED
                )
            )
        ),
        BloodRequest(
            id = "nearby-req-2",
            patientName = "Ananya Verma",
            bloodGroup = BloodGroup.A_POSITIVE,
            unitsNeeded = 2,
            hospitalName = "Manipal Hospital",
            address = "98 HAL Old Airport Rd",
            city = "Bengaluru",
            state = "Karnataka",
            contactPhone = "+91 99001 44552",
            urgency = RequestUrgency.HIGH,
            notes = "Scheduled cardiac procedure tomorrow morning.",
            status = RequestStatus.OPEN,
            createdAtLabel = "2026-12-02",
            unitsFulfilled = 0,
            distanceKm = 6.8,
            progressUpdates = listOf(
                RequestProgressUpdate(
                    id = "upd-3",
                    title = "Request Created",
                    description = "Awaiting donor and blood bank responses.",
                    timestampLabel = "1h ago",
                    authorName = "Family Contact",
                    status = RequestStatus.OPEN
                )
            )
        ),
        BloodRequest(
            id = "nearby-req-3",
            patientName = "Suresh Nair",
            bloodGroup = BloodGroup.B_POSITIVE,
            unitsNeeded = 2,
            hospitalName = "Ruby Hall Clinic",
            address = "40 Sassoon Road",
            city = "Pune",
            state = "Maharashtra",
            contactPhone = "+91 98220 77889",
            urgency = RequestUrgency.NORMAL,
            notes = "Thalassemia support transfusion.",
            status = RequestStatus.OPEN,
            createdAtLabel = "2026-12-01",
            unitsFulfilled = 0,
            distanceKm = 12.4
        )
    )

    private fun defaultCamps(): List<DonationCamp> = listOf(
        DonationCamp(
            id = "camp-1",
            title = "Indiranagar Winter Blood Drive",
            organizerName = "Central RedHope Blood Bank",
            address = "100 Feet Road Community Hall",
            city = "Bengaluru",
            state = "Karnataka",
            dateLabel = "2026-12-12",
            timeWindow = "09:00 AM - 04:00 PM",
            distanceKm = 4.1,
            targetBloodGroups = listOf(BloodGroup.O_NEGATIVE, BloodGroup.O_POSITIVE, BloodGroup.A_POSITIVE),
            registeredCount = 34,
            capacity = 60,
            description = "Walk-in friendly camp with rapid hemoglobin screening and refreshments."
        ),
        DonationCamp(
            id = "camp-2",
            title = "Tech Park Donor Camp",
            organizerName = "LifeLine NGO & Hospital Network",
            address = "Outer Ring Road, Bellandur",
            city = "Bengaluru",
            state = "Karnataka",
            dateLabel = "2026-12-19",
            timeWindow = "10:00 AM - 05:00 PM",
            distanceKm = 9.5,
            targetBloodGroups = listOf(BloodGroup.B_POSITIVE, BloodGroup.AB_NEGATIVE, BloodGroup.O_NEGATIVE),
            registeredCount = 48,
            capacity = 80,
            description = "Corporate and neighborhood blood donation camp supporting local trauma centers."
        ),
        DonationCamp(
            id = "camp-3",
            title = "Shivajinagar Rural Outreach Camp",
            organizerName = "Sahyadri Blood Foundation",
            address = "District Civic Ground",
            city = "Pune",
            state = "Maharashtra",
            dateLabel = "2026-12-22",
            timeWindow = "08:30 AM - 02:30 PM",
            distanceKm = 14.0,
            targetBloodGroups = listOf(BloodGroup.A_NEGATIVE, BloodGroup.O_POSITIVE),
            registeredCount = 21,
            capacity = 50,
            description = "Regional camp collecting units for rural maternal and emergency care."
        )
    )

    private fun defaultCampaigns(): List<CommunityCampaign> = listOf(
        CommunityCampaign(
            id = "campaign-1",
            title = "Rare Blood Group Network",
            organizerName = "RedHope Community",
            category = CampaignCategory.URGENT_DRIVE,
            summary = "Building a rapid-response circle of O-, AB-, and B- donors ready for emergencies.",
            city = "Bengaluru",
            dateRangeLabel = "Dec 2026",
            participantsCount = 142
        ),
        CommunityCampaign(
            id = "campaign-2",
            title = "Rural Maternal Blood Access",
            organizerName = "Sahyadri Blood Foundation",
            category = CampaignCategory.RURAL_OUTREACH,
            summary = "Supporting district clinics with monthly voluntary donation drives.",
            city = "Pune",
            dateRangeLabel = "Dec 2026 - Jan 2027",
            participantsCount = 89,
            isRuralOutreach = true
        ),
        CommunityCampaign(
            id = "campaign-3",
            title = "First-Time Donor Awareness Week",
            organizerName = "LifeLine NGO",
            category = CampaignCategory.AWARENESS,
            summary = "Helping first-time donors learn eligibility rules and dispel donation myths.",
            city = "All Cities",
            dateRangeLabel = "Dec 10 - Dec 17",
            participantsCount = 215
        )
    )

    private companion object {
        const val PREFS_NAME = "redhope_phase2_store"
        const val KEY_NEARBY_REQUESTS = "nearby_requests"
        const val KEY_DONATION_HISTORY = "donation_history"
        const val KEY_CAMPS = "camps"
        const val KEY_CAMPAIGNS = "campaigns"
        const val KEY_NOTIFICATION_PREFS = "notification_prefs"
        const val KEY_LOCAL_NOTIFICATIONS = "local_notifications"
    }
}

@Serializable
private data class StoredResponder(
    val id: String,
    val responderName: String,
    val responderType: String,
    val status: String,
    val unitsCommitted: Int,
    val message: String,
    val contactPhone: String,
    val respondedAtLabel: String
)

@Serializable
private data class StoredProgressUpdate(
    val id: String,
    val title: String,
    val description: String,
    val timestampLabel: String,
    val authorName: String,
    val status: String
)

@Serializable
private data class StoredBloodRequest(
    val id: String,
    val patientName: String,
    val bloodGroup: String,
    val unitsNeeded: Int,
    val hospitalName: String,
    val address: String,
    val city: String,
    val state: String,
    val contactPhone: String,
    val urgency: String,
    val notes: String,
    val status: String,
    val createdAtLabel: String,
    val matchedOrganizationName: String? = null,
    val unitsFulfilled: Int = 0,
    val distanceKm: Double? = null,
    val responders: List<StoredResponder> = emptyList(),
    val progressUpdates: List<StoredProgressUpdate> = emptyList(),
    val myDonorResponse: String? = null,
    val isVerifiedRequest: Boolean = false,
    val verificationLabel: String = "Community Submitted",
    val reportCount: Int = 0,
    val isFlaggedByMe: Boolean = false
)

@Serializable
private data class StoredDonationRecord(
    val id: String,
    val donationDate: String,
    val organizationName: String,
    val city: String,
    val bloodGroup: String,
    val unitsDonated: Int,
    val campName: String? = null,
    val notes: String = ""
)

@Serializable
private data class StoredDonationCamp(
    val id: String,
    val title: String,
    val organizerName: String,
    val address: String,
    val city: String,
    val state: String,
    val dateLabel: String,
    val timeWindow: String,
    val distanceKm: Double? = null,
    val targetBloodGroups: List<String> = emptyList(),
    val registeredCount: Int = 0,
    val capacity: Int = 50,
    val isRegistered: Boolean = false,
    val reminderEnabled: Boolean = false,
    val description: String = "",
    val isRuralOutreach: Boolean = false,
    val partnerBadge: String = "Verified Organizer"
)

@Serializable
private data class StoredCampaign(
    val id: String,
    val title: String,
    val organizerName: String,
    val category: String,
    val summary: String,
    val city: String,
    val dateRangeLabel: String,
    val participantsCount: Int = 0,
    val isJoined: Boolean = false,
    val isRuralOutreach: Boolean = false
)

@Serializable
private data class StoredNotificationPreferences(
    val donorRequestAlerts: Boolean = true,
    val urgentRequestsOnly: Boolean = false,
    val maxAlertRadiusKm: Int = 25,
    val campReminders: Boolean = true,
    val donationEligibilityReminders: Boolean = true,
    val campaignUpdates: Boolean = true
)

@Serializable
private data class StoredNotification(
    val id: String,
    val title: String,
    val message: String,
    val category: String,
    val timestampLabel: String,
    val isRead: Boolean,
    val relatedRequestId: String? = null
)

private fun BloodRequest.toStored() = StoredBloodRequest(
    id = id,
    patientName = patientName,
    bloodGroup = bloodGroup.apiValue,
    unitsNeeded = unitsNeeded,
    hospitalName = hospitalName,
    address = address,
    city = city,
    state = state,
    contactPhone = contactPhone,
    urgency = urgency.apiValue,
    notes = notes,
    status = status.apiValue,
    createdAtLabel = createdAtLabel,
    matchedOrganizationName = matchedOrganizationName,
    unitsFulfilled = unitsFulfilled,
    distanceKm = distanceKm,
    responders = responders.map {
        StoredResponder(
            id = it.id,
            responderName = it.responderName,
            responderType = it.responderType.name,
            status = it.status.apiValue,
            unitsCommitted = it.unitsCommitted,
            message = it.message,
            contactPhone = it.contactPhone,
            respondedAtLabel = it.respondedAtLabel
        )
    },
    progressUpdates = progressUpdates.map {
        StoredProgressUpdate(
            id = it.id,
            title = it.title,
            description = it.description,
            timestampLabel = it.timestampLabel,
            authorName = it.authorName,
            status = it.status.apiValue
        )
    },
    myDonorResponse = myDonorResponse?.apiValue,
    isVerifiedRequest = isVerifiedRequest,
    verificationLabel = verificationLabel,
    reportCount = reportCount,
    isFlaggedByMe = isFlaggedByMe
)

private fun StoredBloodRequest.toDomain() = BloodRequest(
    id = id,
    patientName = patientName,
    bloodGroup = BloodGroup.fromApiValue(bloodGroup) ?: BloodGroup.O_POSITIVE,
    unitsNeeded = unitsNeeded,
    hospitalName = hospitalName,
    address = address,
    city = city,
    state = state,
    contactPhone = contactPhone,
    urgency = RequestUrgency.fromApiValue(urgency),
    notes = notes,
    status = RequestStatus.fromApiValue(status),
    createdAtLabel = createdAtLabel,
    matchedOrganizationName = matchedOrganizationName,
    unitsFulfilled = unitsFulfilled,
    distanceKm = distanceKm,
    responders = responders.map {
        RequestResponder(
            id = it.id,
            responderName = it.responderName,
            responderType = runCatching { ResponderType.valueOf(it.responderType) }.getOrDefault(ResponderType.DONOR),
            status = DonorResponseStatus.fromApiValue(it.status),
            unitsCommitted = it.unitsCommitted,
            message = it.message,
            contactPhone = it.contactPhone,
            respondedAtLabel = it.respondedAtLabel
        )
    },
    progressUpdates = progressUpdates.map {
        RequestProgressUpdate(
            id = it.id,
            title = it.title,
            description = it.description,
            timestampLabel = it.timestampLabel,
            authorName = it.authorName,
            status = RequestStatus.fromApiValue(it.status)
        )
    },
    myDonorResponse = myDonorResponse?.let { DonorResponseStatus.fromApiValue(it) },
    isVerifiedRequest = isVerifiedRequest,
    verificationLabel = verificationLabel,
    reportCount = reportCount,
    isFlaggedByMe = isFlaggedByMe
)

private fun DonationRecord.toStored() = StoredDonationRecord(
    id = id,
    donationDate = donationDate,
    organizationName = organizationName,
    city = city,
    bloodGroup = bloodGroup.apiValue,
    unitsDonated = unitsDonated,
    campName = campName,
    notes = notes
)

private fun StoredDonationRecord.toDomain() = DonationRecord(
    id = id,
    donationDate = donationDate,
    organizationName = organizationName,
    city = city,
    bloodGroup = BloodGroup.fromApiValue(bloodGroup) ?: BloodGroup.O_POSITIVE,
    unitsDonated = unitsDonated,
    campName = campName,
    notes = notes
)

private fun DonationCamp.toStored() = StoredDonationCamp(
    id = id,
    title = title,
    organizerName = organizerName,
    address = address,
    city = city,
    state = state,
    dateLabel = dateLabel,
    timeWindow = timeWindow,
    distanceKm = distanceKm,
    targetBloodGroups = targetBloodGroups.map { it.apiValue },
    registeredCount = registeredCount,
    capacity = capacity,
    isRegistered = isRegistered,
    reminderEnabled = reminderEnabled,
    description = description,
    isRuralOutreach = isRuralOutreach,
    partnerBadge = partnerBadge
)

private fun StoredDonationCamp.toDomain() = DonationCamp(
    id = id,
    title = title,
    organizerName = organizerName,
    address = address,
    city = city,
    state = state,
    dateLabel = dateLabel,
    timeWindow = timeWindow,
    distanceKm = distanceKm,
    targetBloodGroups = targetBloodGroups.mapNotNull { BloodGroup.fromApiValue(it) },
    registeredCount = registeredCount,
    capacity = capacity,
    isRegistered = isRegistered,
    reminderEnabled = reminderEnabled,
    description = description,
    isRuralOutreach = isRuralOutreach,
    partnerBadge = partnerBadge
)

private fun CommunityCampaign.toStored() = StoredCampaign(
    id = id,
    title = title,
    organizerName = organizerName,
    category = category.name,
    summary = summary,
    city = city,
    dateRangeLabel = dateRangeLabel,
    participantsCount = participantsCount,
    isJoined = isJoined,
    isRuralOutreach = isRuralOutreach
)

private fun StoredCampaign.toDomain() = CommunityCampaign(
    id = id,
    title = title,
    organizerName = organizerName,
    category = runCatching { CampaignCategory.valueOf(category) }.getOrDefault(CampaignCategory.AWARENESS),
    summary = summary,
    city = city,
    dateRangeLabel = dateRangeLabel,
    participantsCount = participantsCount,
    isJoined = isJoined,
    isRuralOutreach = isRuralOutreach
)

private fun NotificationPreferences.toStored() = StoredNotificationPreferences(
    donorRequestAlerts = donorRequestAlerts,
    urgentRequestsOnly = urgentRequestsOnly,
    maxAlertRadiusKm = maxAlertRadiusKm,
    campReminders = campReminders,
    donationEligibilityReminders = donationEligibilityReminders,
    campaignUpdates = campaignUpdates
)

private fun StoredNotificationPreferences.toDomain() = NotificationPreferences(
    donorRequestAlerts = donorRequestAlerts,
    urgentRequestsOnly = urgentRequestsOnly,
    maxAlertRadiusKm = maxAlertRadiusKm,
    campReminders = campReminders,
    donationEligibilityReminders = donationEligibilityReminders,
    campaignUpdates = campaignUpdates
)

private fun AppNotification.toStored() = StoredNotification(
    id = id,
    title = title,
    message = message,
    category = category.name,
    timestampLabel = timestampLabel,
    isRead = isRead,
    relatedRequestId = relatedRequestId
)

private fun StoredNotification.toDomain() = AppNotification(
    id = id,
    title = title,
    message = message,
    category = runCatching { NotificationCategory.valueOf(category) }.getOrDefault(NotificationCategory.SYSTEM),
    timestampLabel = timestampLabel,
    isRead = isRead,
    relatedRequestId = relatedRequestId
)
