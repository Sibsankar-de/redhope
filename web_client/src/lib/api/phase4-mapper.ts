import {
  BLOOD_GROUPS,
  type AvailabilityStatus,
  type BloodAvailabilityTrendPoint,
  type BloodGroup,
  type CollaborationStatus,
  type CommunityFeedback,
  type EcosystemPartner,
  type ExpiryRiskItem,
  type ExternalDataSource,
  type ExternalSourceType,
  type InterOrgCollaboration,
  type OrganizationAnalyticsReport,
  type OrganizationType,
  type PartnershipStatus,
  type RegionalOutreachZone,
  type RequestIntegrityFlag,
  type RequestModerationStatus,
} from "@/domain/types";

export interface BackendAnalyticsOverview {
  organizationId: string;
  organizationName: string;
  inventory: {
    totalUnitsAvailable: number;
    criticalOrOutOfStockGroups: number;
    freshnessLevel: string;
    lastUpdatedAgeHours: number | null;
  };
  requests: {
    distributedCount: number;
    responsesCount: number;
    fulfilledResponses: number;
    responseRatePct: number;
    fulfilmentRatePct: number;
  };
  donations: {
    totalRecords: number;
    totalUnitsCollected: number;
    verifiedRecords: number;
    uniqueDonors: number;
  };
  camps: {
    totalCamps: number;
    totalRegistrations: number;
    convertedRegistrations: number;
    conversionRatePct: number;
  };
  ecosystem: {
    campaignsCount: number;
    volunteerCount: number;
    activePartnershipsCount: number;
  };
}

export interface BackendInventoryTrends {
  byBloodGroup: Array<{
    bloodGroup: BloodGroup;
    currentUnits: number;
    status: AvailabilityStatus;
    inflowUnits: number;
    outflowUnits: number;
    netDelta: number;
    updatesCount: number;
  }>;
}

export interface BackendExpiringInventory {
  expiringLots?: Array<{
    bloodGroup: BloodGroup;
    units: number;
    expiresAt: string;
    lotCode?: string | null;
  }>;
  staleInventories?: Array<{
    bloodGroup: BloodGroup;
    unitsAvailable: number;
    updatedAt: string;
  }>;
}

export interface BackendPartnership {
  id: string;
  initiatorOrgId: string;
  receiverOrgId: string;
  type: string;
  status: "PENDING" | "ACTIVE" | "REJECTED" | "ENDED";
  notes: string | null;
  updatedAt: string;
  initiatorOrg: {
    id: string;
    name: string;
    type: OrganizationType;
    city: string;
    state: string;
  };
  receiverOrg: {
    id: string;
    name: string;
    type: OrganizationType;
    city: string;
    state: string;
  };
}

export interface BackendCollaboration {
  id: string;
  senderOrgId: string;
  receiverOrgId: string;
  type: string;
  bloodGroup: BloodGroup | null;
  unitsRequested: number | null;
  title: string;
  message: string;
  status: "PENDING" | "ACCEPTED" | "FULFILLED" | "DECLINED";
  createdAt: string;
  updatedAt: string;
  senderOrg?: { id: string; name: string };
  receiverOrg?: { id: string; name: string };
}

export interface BackendExternalSource {
  id: string;
  name: string;
  providerType:
    | "BLOOD_BANK_NETWORK"
    | "HOSPITAL_SYSTEM"
    | "GOVERNMENT_PORTAL"
    | "NGO_REGISTRY";
  region: string;
  endpointUrl: string | null;
  isActive: boolean;
  lastSyncedAt: string | null;
  syncStatus: string;
}

export interface BackendOutreachResponse {
  camps: Array<{ id: string; city: string; state?: string }>;
  campaigns: Array<{ id: string; city: string; state?: string }>;
  organizations: Array<{
    id: string;
    name: string;
    city: string;
    state: string;
  }>;
}

export interface BackendAbuseReport {
  id: string;
  targetType: "BLOOD_REQUEST" | "ORGANIZATION";
  targetId: string;
  reason: string;
  details: string;
  status: "OPEN" | "UNDER_REVIEW" | "RESOLVED" | "DISMISSED";
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BackendFeedbackItem {
  id: string;
  category: string;
  rating: number;
  comment: string;
  status: "PUBLISHED" | "UNDER_REVIEW" | "HIDDEN";
  createdAt: string;
  user?: { name?: string | null };
}

export function mapBackendAnalyticsToReport(
  overview: BackendAnalyticsOverview,
  trendsRes: BackendInventoryTrends,
  expiringRes: BackendExpiringInventory,
): OrganizationAnalyticsReport {
  const isStaleAll = overview.inventory.freshnessLevel === "STALE";
  const trends: BloodAvailabilityTrendPoint[] = BLOOD_GROUPS.map((group) => {
    const match = trendsRes.byBloodGroup.find((b) => b.bloodGroup === group);
    return {
      bloodGroup: group,
      currentUnits: match?.currentUnits ?? 0,
      netDelta: match?.netDelta ?? 0,
      restockedUnits: match?.inflowUnits ?? 0,
      dispatchedUnits: match?.outflowUnits ?? 0,
      status: match?.status ?? "OUT_OF_STOCK",
      lastUpdatedAt: null,
      isStale: isStaleAll,
    };
  });

  const totalRestocked = trends.reduce((s, t) => s + t.restockedUnits, 0);
  const totalDispatched = trends.reduce((s, t) => s + t.dispatchedUnits, 0);

  const expiryRisks: ExpiryRiskItem[] = (expiringRes.expiringLots ?? []).map(
    (lot) => ({
      bloodGroup: lot.bloodGroup,
      unitsAvailable: lot.units,
      daysSinceUpdate: Math.max(
        0,
        Math.ceil(
          (Date.parse(lot.expiresAt) - Date.now()) / (1000 * 60 * 60 * 24),
        ),
      ),
      riskLevel: "HIGH",
      recommendation: lot.lotCode
        ? `Lot ${lot.lotCode} expires soon — prioritize FIFO dispatch.`
        : "Expiring lot detected — prioritize FIFO dispatch.",
    }),
  );

  const stockHealthScore = Math.max(
    0,
    Math.round(
      ((BLOOD_GROUPS.length - overview.inventory.criticalOrOutOfStockGroups) /
        BLOOD_GROUPS.length) *
        100,
    ),
  );
  const fulfilmentScore = overview.requests.fulfilmentRatePct;
  const dataFreshnessScore =
    overview.inventory.freshnessLevel === "FRESH"
      ? 100
      : overview.inventory.freshnessLevel === "AGING"
        ? 75
        : 45;
  const communityScore = Math.min(
    100,
    Math.round(overview.camps.conversionRatePct * 0.7 + overview.ecosystem.campaignsCount * 10),
  );
  const overallScore = Math.round(
    stockHealthScore * 0.3 +
      fulfilmentScore * 0.3 +
      dataFreshnessScore * 0.25 +
      communityScore * 0.15,
  );

  return {
    organizationName: overview.organizationName,
    generatedAt: new Date().toISOString(),
    availabilityTrends: trends,
    movementSummary: {
      totalRestocked,
      totalDispatched,
      netChange: totalRestocked - totalDispatched,
      totalEvents: trendsRes.byBloodGroup.reduce(
        (s, b) => s + b.updatesCount,
        0,
      ),
      staleGroupsCount: isStaleAll ? BLOOD_GROUPS.length : 0,
    },
    expiryRisks,
    donationStats: {
      totalDonations: overview.donations.totalRecords,
      totalUnits: overview.donations.totalUnitsCollected,
      byType: {
        WHOLE_BLOOD: overview.donations.totalUnitsCollected,
        PLATELETS: 0,
        PLASMA: 0,
        DOUBLE_RED: 0,
      },
      repeatDonorRate:
        overview.donations.totalRecords > 0 && overview.donations.uniqueDonors > 0
          ? Math.max(
              0,
              Math.round(
                ((overview.donations.totalRecords -
                  overview.donations.uniqueDonors) /
                  overview.donations.totalRecords) *
                  100,
              ),
            )
          : 0,
      averageUnitsPerDonation:
        overview.donations.totalRecords > 0
          ? Number(
              (
                overview.donations.totalUnitsCollected /
                overview.donations.totalRecords
              ).toFixed(2),
            )
          : 0,
    },
    fulfilmentAnalytics: {
      totalRequests: overview.requests.responsesCount,
      openCount: Math.max(
        0,
        overview.requests.responsesCount - overview.requests.fulfilledResponses,
      ),
      fulfilledCount: overview.requests.fulfilledResponses,
      partiallyFulfilledCount: 0,
      fulfilmentRate: overview.requests.fulfilmentRatePct,
      byUrgency: {
        CRITICAL: { total: 0, fulfilled: 0, unitsRequired: 0 },
        HIGH: { total: 0, fulfilled: 0, unitsRequired: 0 },
        NORMAL: {
          total: overview.requests.responsesCount,
          fulfilled: overview.requests.fulfilledResponses,
          unitsRequired: 0,
        },
      },
    },
    campAnalytics: [],
    performanceScore: {
      overallScore,
      stockHealthScore,
      fulfilmentScore,
      dataFreshnessScore,
      communityScore,
      grade:
        overallScore >= 85
          ? "A"
          : overallScore >= 70
            ? "B"
            : overallScore >= 55
              ? "C"
              : "D",
    },
    activeCampaignsCount: overview.ecosystem.campaignsCount,
    eligibleDonorsCount: overview.donations.uniqueDonors,
  };
}

export function mapBackendPartnershipToPartner(
  p: BackendPartnership,
  myOrgId?: string,
): EcosystemPartner {
  const peer =
    myOrgId && p.initiatorOrgId === myOrgId ? p.receiverOrg : p.receiverOrg;
  const status: PartnershipStatus =
    p.status === "ACTIVE"
      ? "ACTIVE"
      : p.status === "PENDING"
        ? "MOU_PENDING"
        : "PAUSED";
  return {
    id: p.id,
    organizationName: peer.name,
    type: peer.type,
    city: peer.city,
    state: peer.state,
    isRuralOutreach: p.type === "NGO_OUTREACH",
    tier: p.type === "GOVERNMENT_HEALTH_SYNC" ? "STRATEGIC" : "REGIONAL",
    status,
    sharedBloodGroups: ["O_POS", "O_NEG"],
    contactEmail: "partner@redhope.org",
    contactPhone: "Verified Network Partner",
    lastSyncedAt: p.updatedAt,
    reliabilityScore: status === "ACTIVE" ? 95 : 85,
  };
}

export function mapBackendCollaboration(
  c: BackendCollaboration,
  myOrgId?: string,
): InterOrgCollaboration {
  const isOutgoing = myOrgId ? c.senderOrgId === myOrgId : true;
  const status: CollaborationStatus =
    c.status === "FULFILLED"
      ? "COMPLETED"
      : c.status === "ACCEPTED"
        ? "ACCEPTED"
        : c.status === "DECLINED"
          ? "DECLINED"
          : "OPEN";
  return {
    id: c.id,
    partnerId: isOutgoing ? c.receiverOrgId : c.senderOrgId,
    partnerName: isOutgoing
      ? (c.receiverOrg?.name ?? c.receiverOrgId)
      : (c.senderOrg?.name ?? c.senderOrgId),
    direction: isOutgoing ? "OUTGOING" : "INCOMING",
    bloodGroup: c.bloodGroup ?? "O_POS",
    units: c.unitsRequested ?? 1,
    urgency: c.type === "EMERGENCY_BACKUP" ? "CRITICAL" : "HIGH",
    status,
    notes: c.message || c.title,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

export function mapBackendExternalSource(
  s: BackendExternalSource,
): ExternalDataSource {
  const typeMap: Record<
    BackendExternalSource["providerType"],
    ExternalSourceType
  > = {
    GOVERNMENT_PORTAL: "GOVERNMENT_REGISTRY",
    HOSPITAL_SYSTEM: "HOSPITAL_LIMS",
    BLOOD_BANK_NETWORK: "STATE_BLOOD_COUNCIL",
    NGO_REGISTRY: "NGO_FEED",
  };
  const freshnessMinutes = s.lastSyncedAt
    ? Math.max(
        0,
        Math.round((Date.now() - Date.parse(s.lastSyncedAt)) / 60_000),
      )
    : 60;
  return {
    id: s.id,
    name: s.name,
    sourceType: typeMap[s.providerType],
    endpointLabel: s.endpointUrl ?? s.region,
    status: !s.isActive
      ? "DISCONNECTED"
      : s.syncStatus === "ERROR"
        ? "DEGRADED"
        : "CONNECTED",
    lastSyncAt: s.lastSyncedAt ?? new Date().toISOString(),
    freshnessMinutes,
    recordsSynced: 0,
    isEnabled: s.isActive,
  };
}

export function mapBackendOutreachToZones(
  res: BackendOutreachResponse,
): RegionalOutreachZone[] {
  const byCity = new Map<
    string,
    { state: string; camps: number; orgs: number }
  >();
  for (const camp of res.camps) {
    const key = camp.city;
    const cur = byCity.get(key) ?? {
      state: camp.state ?? "Regional",
      camps: 0,
      orgs: 0,
    };
    cur.camps += 1;
    byCity.set(key, cur);
  }
  for (const org of res.organizations) {
    const key = org.city;
    const cur = byCity.get(key) ?? {
      state: org.state,
      camps: 0,
      orgs: 0,
    };
    cur.orgs += 1;
    byCity.set(key, cur);
  }
  return Array.from(byCity.entries()).map(([city, counts], idx) => ({
    id: `zone_${idx + 1}`,
    regionName: `${city} Outreach Belt`,
    state: counts.state,
    coverageTier: "RURAL_UNDERSERVED",
    activeCampsCount: counts.camps,
    partnerOrgsCount: counts.orgs,
    populationReached: (counts.camps + counts.orgs) * 2500,
    priorityLevel: "HIGH",
  }));
}

export function mapBackendAbuseReport(
  r: BackendAbuseReport,
): RequestIntegrityFlag {
  const status: RequestModerationStatus =
    r.status === "DISMISSED"
      ? "VERIFIED_SAFE"
      : r.status === "RESOLVED"
        ? "FLAGGED_BLOCKED"
        : "PENDING_REVIEW";
  return {
    id: r.id,
    requestId: r.targetId,
    patientName: `${r.targetType} Report`,
    bloodGroup: "O_POS",
    unitsRequired: 1,
    city: "Platform",
    reason:
      r.reason === "FAKE_REQUEST"
        ? "UNVERIFIED_CONTACT"
        : "COMMUNITY_REPORTED",
    riskScore: r.status === "OPEN" ? 75 : 30,
    status,
    reviewerNotes: r.resolutionNote ?? r.details,
    flaggedAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export function mapBackendFeedback(f: BackendFeedbackItem): CommunityFeedback {
  return {
    id: f.id,
    authorName: f.user?.name ?? "Community Member",
    authorType: "DONOR",
    rating: f.rating,
    category:
      f.category === "CAMP"
        ? "CAMP_EXPERIENCE"
        : f.category === "REQUEST_EXPERIENCE"
          ? "RESPONSE_SPEED"
          : "AVAILABILITY_ACCURACY",
    comment: f.comment,
    status: f.status === "PUBLISHED" ? "RESOLVED" : "OPEN",
    orgReply: null,
    createdAt: f.createdAt,
  };
}
