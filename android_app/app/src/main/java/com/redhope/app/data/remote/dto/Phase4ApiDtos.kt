package com.redhope.app.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class ExternalSourceDto(
    val id: String,
    val name: String,
    val providerType: String,
    val region: String,
    val endpointUrl: String? = null,
    val isActive: Boolean = true,
    val lastSyncedAt: String? = null,
    val syncStatus: String = "IDLE"
)

@Serializable
data class OutreachOrgSummaryDto(
    val id: String,
    val name: String,
    val city: String = ""
)

@Serializable
data class OutreachCampDto(
    val id: String,
    val title: String,
    val city: String,
    val state: String? = null,
    val capacity: Int = 50,
    val organization: OutreachOrgSummaryDto? = null
)

@Serializable
data class OutreachCampaignDto(
    val id: String,
    val title: String,
    val city: String,
    val state: String? = null,
    val summary: String? = null,
    val targetUnits: Int = 50,
    val organization: OutreachOrgSummaryDto? = null
)

@Serializable
data class OutreachOrganizationDto(
    val id: String,
    val name: String,
    val type: String,
    val city: String,
    val state: String,
    val phone: String = ""
)

@Serializable
data class OutreachResponseDto(
    val camps: List<OutreachCampDto> = emptyList(),
    val campaigns: List<OutreachCampaignDto> = emptyList(),
    val organizations: List<OutreachOrganizationDto> = emptyList()
)

@Serializable
data class ApplyVolunteerRequestDto(
    val organizationId: String? = null,
    val campaignId: String? = null,
    val campId: String? = null,
    val role: String,
    val isRuralOutreach: Boolean = false,
    val notes: String? = null
)

@Serializable
data class VolunteerParticipationResponseDto(
    val id: String
)

@Serializable
data class CreateAbuseReportRequestDto(
    val targetType: String,
    val targetId: String,
    val reason: String,
    val details: String
)

@Serializable
data class CreateFeedbackRequestDto(
    val organizationId: String? = null,
    val category: String,
    val referenceId: String? = null,
    val rating: Int,
    val comment: String
)

@Serializable
data class FeedbackUserDto(
    val name: String? = null
)

@Serializable
data class FeedbackDto(
    val id: String,
    val category: String,
    val referenceId: String? = null,
    val rating: Int,
    val comment: String,
    val createdAt: String? = null,
    val user: FeedbackUserDto? = null
)

@Serializable
data class FeedbackListResponseDto(
    val items: List<FeedbackDto> = emptyList()
)
