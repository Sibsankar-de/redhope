package com.redhope.app.data.local

import android.content.Context
import android.content.SharedPreferences
import com.redhope.app.domain.model.CommunityFeedback
import com.redhope.app.domain.model.EcosystemPartner
import com.redhope.app.domain.model.EcosystemPreferences
import com.redhope.app.domain.model.FeedbackTargetType
import com.redhope.app.domain.model.JyotiLanguage
import com.redhope.app.domain.model.OrganizationType
import com.redhope.app.domain.model.PartnerCategory
import com.redhope.app.domain.model.RegionalInitiative
import com.redhope.app.domain.model.VerificationTier
import com.redhope.app.domain.model.VolunteerRole
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class LocalEcosystemStore(context: Context) {

    private val prefs: SharedPreferences =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private val json = Json {
        ignoreUnknownKeys = true
        explicitNulls = false
    }

    fun loadPartners(): List<EcosystemPartner> {
        val raw = prefs.getString(KEY_PARTNERS, null)
        if (raw.isNullOrBlank()) {
            val seeded = defaultPartners()
            savePartners(seeded)
            return seeded
        }
        return runCatching {
            json.decodeFromString<List<StoredPartner>>(raw).map { it.toDomain() }
        }.getOrElse { defaultPartners() }
    }

    fun savePartners(items: List<EcosystemPartner>) {
        prefs.edit().putString(
            KEY_PARTNERS,
            json.encodeToString(items.map { it.toStored() })
        ).apply()
    }

    fun loadInitiatives(): List<RegionalInitiative> {
        val raw = prefs.getString(KEY_INITIATIVES, null)
        if (raw.isNullOrBlank()) {
            val seeded = defaultInitiatives()
            saveInitiatives(seeded)
            return seeded
        }
        return runCatching {
            json.decodeFromString<List<StoredInitiative>>(raw).map { it.toDomain() }
        }.getOrElse { defaultInitiatives() }
    }

    fun saveInitiatives(items: List<RegionalInitiative>) {
        prefs.edit().putString(
            KEY_INITIATIVES,
            json.encodeToString(items.map { it.toStored() })
        ).apply()
    }

    fun loadFeedback(): List<CommunityFeedback> {
        val raw = prefs.getString(KEY_FEEDBACK, null)
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            json.decodeFromString<List<StoredFeedback>>(raw).map { it.toDomain() }
        }.getOrElse { emptyList() }
    }

    fun saveFeedback(items: List<CommunityFeedback>) {
        prefs.edit().putString(
            KEY_FEEDBACK,
            json.encodeToString(items.map { it.toStored() })
        ).apply()
    }

    fun loadPreferences(): EcosystemPreferences {
        val raw = prefs.getString(KEY_ECOSYSTEM_PREFS, null) ?: return EcosystemPreferences()
        return runCatching {
            json.decodeFromString<StoredEcosystemPreferences>(raw).toDomain()
        }.getOrElse { EcosystemPreferences() }
    }

    fun savePreferences(preferences: EcosystemPreferences) {
        prefs.edit().putString(
            KEY_ECOSYSTEM_PREFS,
            json.encodeToString(preferences.toStored())
        ).apply()
    }

    fun loadFlaggedRequestIds(): Set<String> =
        prefs.getStringSet(KEY_FLAGGED_REQUESTS, emptySet())?.toSet() ?: emptySet()

    fun addFlaggedRequestId(requestId: String) {
        val updated = loadFlaggedRequestIds().toMutableSet().apply { add(requestId) }
        prefs.edit().putStringSet(KEY_FLAGGED_REQUESTS, updated).apply()
    }

    private fun defaultPartners(): List<EcosystemPartner> = listOf(
        EcosystemPartner(
            id = "partner-eraktkosh",
            name = "e-RaktKosh National Blood Portal",
            category = PartnerCategory.GOVT_HEALTH_PORTAL,
            city = "National",
            state = "All States",
            regionCoverage = "National & District Blood Banks",
            verificationTier = VerificationTier.GOVT_AUTHORISED,
            isAuthorisedSource = true,
            isGovtIntegrated = true,
            isRuralReach = true,
            freshnessMinutesAgo = 20,
            contactPhone = "104",
            integrationNotes = "Authorised national blood availability registry exploration & district stock sync."
        ),
        EcosystemPartner(
            id = "partner-redcross-ka",
            name = "Indian Red Cross Blood Centre",
            category = PartnerCategory.BLOOD_BANK,
            city = "Bengaluru",
            state = "Karnataka",
            regionCoverage = "Bengaluru Urban & Rural Districts",
            verificationTier = VerificationTier.GOVT_AUTHORISED,
            isAuthorisedSource = true,
            isGovtIntegrated = true,
            isRuralReach = true,
            freshnessMinutesAgo = 12,
            contactPhone = "+91-80-22264205",
            integrationNotes = "Live component availability & rural mobile collection unit partner."
        ),
        EcosystemPartner(
            id = "partner-stjohns",
            name = "St. John's Medical College Hospital",
            category = PartnerCategory.HOSPITAL,
            city = "Bengaluru",
            state = "Karnataka",
            regionCoverage = "South Bengaluru & Hosur Corridor",
            verificationTier = VerificationTier.VERIFIED_PARTNER,
            isAuthorisedSource = true,
            isGovtIntegrated = false,
            isRuralReach = false,
            freshnessMinutesAgo = 35,
            contactPhone = "+91-80-22065000",
            integrationNotes = "24x7 emergency transfusion support & verified hospital request desk."
        ),
        EcosystemPartner(
            id = "partner-sankalp-ngo",
            name = "Sankalp India Foundation",
            category = PartnerCategory.NGO,
            city = "Bengaluru",
            state = "Karnataka",
            regionCoverage = "Karnataka & Maharashtra",
            verificationTier = VerificationTier.VERIFIED_PARTNER,
            isAuthorisedSource = false,
            isGovtIntegrated = false,
            isRuralReach = true,
            freshnessMinutesAgo = 90,
            contactPhone = "+91-9480044444",
            integrationNotes = "Thalassemia support network, voluntary donor mobilization & rural camp partner."
        ),
        EcosystemPartner(
            id = "partner-gramin-health",
            name = "Gramin Swasthya Community Network",
            category = PartnerCategory.COMMUNITY_ORG,
            city = "Tumakuru",
            state = "Karnataka",
            regionCoverage = "Rural Taluks & Primary Health Centres",
            verificationTier = VerificationTier.COMMUNITY_VERIFIED,
            isAuthorisedSource = false,
            isGovtIntegrated = true,
            isRuralReach = true,
            freshnessMinutesAgo = 140,
            contactPhone = "+91-816-2271100",
            integrationNotes = "Local panchayat & PHC volunteer coordination for underserved rural blocks."
        )
    )

    private fun defaultInitiatives(): List<RegionalInitiative> = listOf(
        RegionalInitiative(
            id = "init-rural-karnataka",
            title = "Rural PHC Blood Access Drive",
            regionLabel = "Tumakuru & Kolar Rural Belt",
            city = "Tumakuru",
            state = "Karnataka",
            partnerOrganizationName = "Gramin Swasthya Community Network",
            partnerType = OrganizationType.NGO,
            focusArea = "Rural blood donor registry & PHC transport coordination",
            targetDonors = 250,
            volunteersCount = 38,
            isRuralOutreach = true
        ),
        RegionalInitiative(
            id = "init-bengaluru-rare",
            title = "Rare Blood Group Rapid Network",
            regionLabel = "Bengaluru Metro & Suburbs",
            city = "Bengaluru",
            state = "Karnataka",
            partnerOrganizationName = "Sankalp India Foundation",
            partnerType = OrganizationType.NGO,
            focusArea = "O-, AB-, and Bombay blood group emergency donor standby",
            targetDonors = 150,
            volunteersCount = 24,
            isRuralOutreach = false
        ),
        RegionalInitiative(
            id = "init-pune-youth",
            title = "Campus & Taluk Awareness Mission",
            regionLabel = "Pune & Satara Region",
            city = "Pune",
            state = "Maharashtra",
            partnerOrganizationName = "Jeevan Rekha Blood Centre",
            partnerType = OrganizationType.BLOOD_BANK,
            focusArea = "First-time youth donor orientation & rural college drives",
            targetDonors = 300,
            volunteersCount = 51,
            isRuralOutreach = true
        )
    )

    private companion object {
        const val PREFS_NAME = "redhope_phase4_ecosystem"
        const val KEY_PARTNERS = "ecosystem_partners"
        const val KEY_INITIATIVES = "regional_initiatives"
        const val KEY_FEEDBACK = "community_feedback"
        const val KEY_ECOSYSTEM_PREFS = "ecosystem_preferences"
        const val KEY_FLAGGED_REQUESTS = "flagged_request_ids"
    }
}

@Serializable
private data class StoredPartner(
    val id: String,
    val name: String,
    val category: String,
    val city: String,
    val state: String,
    val regionCoverage: String,
    val verificationTier: String,
    val isAuthorisedSource: Boolean,
    val isGovtIntegrated: Boolean,
    val isRuralReach: Boolean,
    val freshnessMinutesAgo: Int,
    val contactPhone: String,
    val integrationNotes: String
)

@Serializable
private data class StoredInitiative(
    val id: String,
    val title: String,
    val regionLabel: String,
    val city: String,
    val state: String,
    val partnerOrganizationName: String,
    val partnerType: String,
    val focusArea: String,
    val targetDonors: Int,
    val volunteersCount: Int,
    val isVolunteering: Boolean = false,
    val myVolunteerRole: String? = null,
    val isRuralOutreach: Boolean = false
)

@Serializable
private data class StoredFeedback(
    val id: String,
    val targetType: String,
    val targetId: String,
    val targetName: String,
    val rating: Int,
    val comment: String,
    val submittedAtLabel: String
)

@Serializable
private data class StoredEcosystemPreferences(
    val ruralLowBandwidthMode: Boolean = false,
    val highContrastAccessibility: Boolean = false,
    val preferredLanguageCode: String = "en"
)

private fun EcosystemPartner.toStored() = StoredPartner(
    id = id,
    name = name,
    category = category.name,
    city = city,
    state = state,
    regionCoverage = regionCoverage,
    verificationTier = verificationTier.apiValue,
    isAuthorisedSource = isAuthorisedSource,
    isGovtIntegrated = isGovtIntegrated,
    isRuralReach = isRuralReach,
    freshnessMinutesAgo = freshnessMinutesAgo,
    contactPhone = contactPhone,
    integrationNotes = integrationNotes
)

private fun StoredPartner.toDomain() = EcosystemPartner(
    id = id,
    name = name,
    category = runCatching { PartnerCategory.valueOf(category) }.getOrDefault(PartnerCategory.BLOOD_BANK),
    city = city,
    state = state,
    regionCoverage = regionCoverage,
    verificationTier = VerificationTier.fromApiValue(verificationTier),
    isAuthorisedSource = isAuthorisedSource,
    isGovtIntegrated = isGovtIntegrated,
    isRuralReach = isRuralReach,
    freshnessMinutesAgo = freshnessMinutesAgo,
    contactPhone = contactPhone,
    integrationNotes = integrationNotes
)

private fun RegionalInitiative.toStored() = StoredInitiative(
    id = id,
    title = title,
    regionLabel = regionLabel,
    city = city,
    state = state,
    partnerOrganizationName = partnerOrganizationName,
    partnerType = partnerType.apiValue,
    focusArea = focusArea,
    targetDonors = targetDonors,
    volunteersCount = volunteersCount,
    isVolunteering = isVolunteering,
    myVolunteerRole = myVolunteerRole?.name,
    isRuralOutreach = isRuralOutreach
)

private fun StoredInitiative.toDomain() = RegionalInitiative(
    id = id,
    title = title,
    regionLabel = regionLabel,
    city = city,
    state = state,
    partnerOrganizationName = partnerOrganizationName,
    partnerType = OrganizationType.fromApiValue(partnerType),
    focusArea = focusArea,
    targetDonors = targetDonors,
    volunteersCount = volunteersCount,
    isVolunteering = isVolunteering,
    myVolunteerRole = myVolunteerRole?.let { raw -> runCatching { VolunteerRole.valueOf(raw) }.getOrNull() },
    isRuralOutreach = isRuralOutreach
)

private fun CommunityFeedback.toStored() = StoredFeedback(
    id = id,
    targetType = targetType.name,
    targetId = targetId,
    targetName = targetName,
    rating = rating,
    comment = comment,
    submittedAtLabel = submittedAtLabel
)

private fun StoredFeedback.toDomain() = CommunityFeedback(
    id = id,
    targetType = runCatching { FeedbackTargetType.valueOf(targetType) }.getOrDefault(FeedbackTargetType.PLATFORM),
    targetId = targetId,
    targetName = targetName,
    rating = rating,
    comment = comment,
    submittedAtLabel = submittedAtLabel
)

private fun EcosystemPreferences.toStored() = StoredEcosystemPreferences(
    ruralLowBandwidthMode = ruralLowBandwidthMode,
    highContrastAccessibility = highContrastAccessibility,
    preferredLanguageCode = preferredLanguage.code
)

private fun StoredEcosystemPreferences.toDomain() = EcosystemPreferences(
    ruralLowBandwidthMode = ruralLowBandwidthMode,
    highContrastAccessibility = highContrastAccessibility,
    preferredLanguage = JyotiLanguage.fromCode(preferredLanguageCode)
)
