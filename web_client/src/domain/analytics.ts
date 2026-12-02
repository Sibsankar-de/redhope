import { getDonorEligibility } from "./blood";
import {
  BLOOD_GROUPS,
  type AiOperationalSnapshot,
  type BloodAvailabilityTrendPoint,
  type CampAnalyticsItem,
  type DonationStatistics,
  type DonationType,
  type ExpiryRiskItem,
  type ExpiryRiskLevel,
  type InventoryMovementSummary,
  type OrganizationAnalyticsReport,
  type OrganizationPerformanceScore,
  type RequestFulfilmentAnalytics,
  type RequestUrgency,
} from "./types";

const STALE_THRESHOLD_HOURS = 48;

function daysBetween(isoDate: string | null | undefined, nowMs: number): number {
  if (!isoDate) return 30;
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return 30;
  return Math.max(0, Math.floor((nowMs - parsed) / (1000 * 60 * 60 * 24)));
}

function hoursBetween(isoDate: string | null | undefined, nowMs: number): number {
  if (!isoDate) return 999;
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return 999;
  return Math.max(0, Math.floor((nowMs - parsed) / (1000 * 60 * 60)));
}

function buildAvailabilityTrends(
  snapshot: AiOperationalSnapshot,
  nowMs: number,
): {
  trends: BloodAvailabilityTrendPoint[];
  movementSummary: InventoryMovementSummary;
} {
  let totalRestocked = 0;
  let totalDispatched = 0;
  let staleGroupsCount = 0;

  const trends: BloodAvailabilityTrendPoint[] = BLOOD_GROUPS.map((group) => {
    const item = snapshot.inventory.find((entry) => entry.bloodGroup === group);
    const groupHistory = snapshot.inventoryHistory.filter(
      (entry) => entry.bloodGroup === group,
    );

    let restockedUnits = 0;
    let dispatchedUnits = 0;
    let netDelta = 0;

    for (const entry of groupHistory) {
      netDelta += entry.changeDelta;
      if (entry.changeDelta > 0) {
        restockedUnits += entry.changeDelta;
      } else if (entry.changeDelta < 0) {
        dispatchedUnits += Math.abs(entry.changeDelta);
      }
    }

    totalRestocked += restockedUnits;
    totalDispatched += dispatchedUnits;

    const lastUpdatedAt = item?.updatedAt ?? null;
    const isStale = hoursBetween(lastUpdatedAt, nowMs) > STALE_THRESHOLD_HOURS;
    if (isStale) {
      staleGroupsCount += 1;
    }

    return {
      bloodGroup: group,
      currentUnits: item?.unitsAvailable ?? 0,
      netDelta,
      restockedUnits,
      dispatchedUnits,
      status: item?.status ?? "OUT_OF_STOCK",
      lastUpdatedAt,
      isStale,
    };
  });

  return {
    trends,
    movementSummary: {
      totalRestocked,
      totalDispatched,
      netChange: totalRestocked - totalDispatched,
      totalEvents: snapshot.inventoryHistory.length,
      staleGroupsCount,
    },
  };
}

function buildExpiryRisks(
  snapshot: AiOperationalSnapshot,
  nowMs: number,
): ExpiryRiskItem[] {
  const risks: ExpiryRiskItem[] = [];

  for (const group of BLOOD_GROUPS) {
    const item = snapshot.inventory.find((entry) => entry.bloodGroup === group);
    const unitsAvailable = item?.unitsAvailable ?? 0;
    if (unitsAvailable <= 0) continue;

    const daysSinceUpdate = daysBetween(item?.updatedAt, nowMs);
    const outgoingEvents = snapshot.inventoryHistory.filter(
      (entry) => entry.bloodGroup === group && entry.changeDelta < 0,
    ).length;

    let riskLevel: ExpiryRiskLevel = "LOW";
    let recommendation = "Turnover velocity is healthy.";

    if (daysSinceUpdate >= 14 || (daysSinceUpdate >= 7 && outgoingEvents === 0 && unitsAvailable >= 8)) {
      riskLevel = "HIGH";
      recommendation =
        "Prioritize FIFO dispatch or offer surplus units to partner hospitals.";
    } else if (daysSinceUpdate >= 5 || (outgoingEvents === 0 && unitsAvailable >= 12)) {
      riskLevel = "MODERATE";
      recommendation =
        "Verify component shelf dates and schedule rotation check.";
    }

    risks.push({
      bloodGroup: group,
      unitsAvailable,
      daysSinceUpdate,
      riskLevel,
      recommendation,
    });
  }

  const order: Record<ExpiryRiskLevel, number> = {
    HIGH: 0,
    MODERATE: 1,
    LOW: 2,
  };

  return risks.sort((a, b) => order[a.riskLevel] - order[b.riskLevel]);
}

function buildDonationStats(snapshot: AiOperationalSnapshot): DonationStatistics {
  const byType: Record<DonationType, number> = {
    WHOLE_BLOOD: 0,
    PLATELETS: 0,
    PLASMA: 0,
    DOUBLE_RED: 0,
  };

  const donorCounts = new Map<string, number>();
  let totalUnits = 0;

  for (const record of snapshot.donations) {
    totalUnits += record.units;
    byType[record.donationType] = (byType[record.donationType] ?? 0) + record.units;
    const key = record.donorId ?? record.donorName.toLowerCase();
    donorCounts.set(key, (donorCounts.get(key) ?? 0) + 1);
  }

  const uniqueDonors = donorCounts.size;
  const repeatDonors = Array.from(donorCounts.values()).filter((c) => c > 1).length;
  const repeatDonorRate =
    uniqueDonors > 0 ? Math.round((repeatDonors / uniqueDonors) * 100) : 0;

  const totalDonations = snapshot.donations.length;
  const averageUnitsPerDonation =
    totalDonations > 0 ? Number((totalUnits / totalDonations).toFixed(2)) : 0;

  return {
    totalDonations,
    totalUnits,
    byType,
    repeatDonorRate,
    averageUnitsPerDonation,
  };
}

function buildFulfilmentAnalytics(
  snapshot: AiOperationalSnapshot,
): RequestFulfilmentAnalytics {
  const byUrgency: Record<
    RequestUrgency,
    { total: number; fulfilled: number; unitsRequired: number }
  > = {
    CRITICAL: { total: 0, fulfilled: 0, unitsRequired: 0 },
    HIGH: { total: 0, fulfilled: 0, unitsRequired: 0 },
    NORMAL: { total: 0, fulfilled: 0, unitsRequired: 0 },
  };

  let openCount = 0;
  let fulfilledCount = 0;
  let partiallyFulfilledCount = 0;

  for (const req of snapshot.requests) {
    const bucket = byUrgency[req.urgency];
    bucket.total += 1;
    bucket.unitsRequired += req.unitsRequired;

    if (req.status === "FULFILLED") {
      fulfilledCount += 1;
      bucket.fulfilled += 1;
    } else if (req.status === "PARTIALLY_FULFILLED") {
      partiallyFulfilledCount += 1;
    } else if (req.status === "OPEN" || req.status === "ACCEPTED") {
      openCount += 1;
    }
  }

  const totalRequests = snapshot.requests.length;
  const fulfilmentRate =
    totalRequests > 0 ? Math.round((fulfilledCount / totalRequests) * 100) : 0;

  return {
    totalRequests,
    openCount,
    fulfilledCount,
    partiallyFulfilledCount,
    fulfilmentRate,
    byUrgency,
  };
}

function buildCampAnalytics(snapshot: AiOperationalSnapshot): CampAnalyticsItem[] {
  return snapshot.camps.map((camp) => {
    const utilizationRate =
      camp.capacity > 0
        ? Math.min(100, Math.round((camp.registeredCount / camp.capacity) * 100))
        : 0;
    const conversionRate =
      camp.registeredCount > 0
        ? Math.min(
            100,
            Math.round((camp.collectedUnits / camp.registeredCount) * 100),
          )
        : 0;

    return {
      id: camp.id,
      title: camp.title,
      city: camp.city,
      status: camp.status,
      registeredCount: camp.registeredCount,
      capacity: camp.capacity,
      collectedUnits: camp.collectedUnits,
      targetUnits: camp.targetUnits,
      utilizationRate,
      conversionRate,
    };
  });
}

function buildPerformanceScore(
  trends: BloodAvailabilityTrendPoint[],
  movementSummary: InventoryMovementSummary,
  fulfilmentAnalytics: RequestFulfilmentAnalytics,
  camps: CampAnalyticsItem[],
  activeCampaignsCount: number,
): OrganizationPerformanceScore {
  const healthyGroups = trends.filter(
    (t) => t.status === "AVAILABLE" || t.status === "LOW",
  ).length;
  const stockHealthScore = Math.round((healthyGroups / BLOOD_GROUPS.length) * 100);

  const fulfilmentScore =
    fulfilmentAnalytics.totalRequests > 0
      ? fulfilmentAnalytics.fulfilmentRate
      : 80;

  const freshGroups = BLOOD_GROUPS.length - movementSummary.staleGroupsCount;
  const dataFreshnessScore = Math.round(
    (freshGroups / BLOOD_GROUPS.length) * 100,
  );

  const avgCampConversion =
    camps.length > 0
      ? Math.round(
          camps.reduce((sum, c) => sum + c.conversionRate, 0) / camps.length,
        )
      : 50;
  const communityScore = Math.min(
    100,
    Math.round(avgCampConversion * 0.7 + Math.min(activeCampaignsCount, 3) * 10),
  );

  const overallScore = Math.round(
    stockHealthScore * 0.3 +
      fulfilmentScore * 0.3 +
      dataFreshnessScore * 0.25 +
      communityScore * 0.15,
  );

  const grade: OrganizationPerformanceScore["grade"] =
    overallScore >= 85
      ? "A"
      : overallScore >= 70
        ? "B"
        : overallScore >= 55
          ? "C"
          : "D";

  return {
    overallScore,
    stockHealthScore,
    fulfilmentScore,
    dataFreshnessScore,
    communityScore,
    grade,
  };
}

export function buildOrganizationAnalyticsReport(
  snapshot: AiOperationalSnapshot,
  now: Date = new Date(),
): OrganizationAnalyticsReport {
  const nowMs = now.getTime();
  const { trends, movementSummary } = buildAvailabilityTrends(snapshot, nowMs);
  const expiryRisks = buildExpiryRisks(snapshot, nowMs);
  const donationStats = buildDonationStats(snapshot);
  const fulfilmentAnalytics = buildFulfilmentAnalytics(snapshot);
  const campAnalytics = buildCampAnalytics(snapshot);

  const activeCampaignsCount = snapshot.campaigns.filter(
    (c) => c.status === "ACTIVE",
  ).length;
  const eligibleDonorsCount = snapshot.donors.filter(
    (d) => d.isAvailable && getDonorEligibility(d.lastDonationDate).eligible,
  ).length;

  const performanceScore = buildPerformanceScore(
    trends,
    movementSummary,
    fulfilmentAnalytics,
    campAnalytics,
    activeCampaignsCount,
  );

  return {
    organizationName: snapshot.organizationName,
    generatedAt: now.toISOString(),
    availabilityTrends: trends,
    movementSummary,
    expiryRisks,
    donationStats,
    fulfilmentAnalytics,
    campAnalytics,
    performanceScore,
    activeCampaignsCount,
    eligibleDonorsCount,
  };
}

export function formatAnalyticsCsv(report: OrganizationAnalyticsReport): string {
  const headers = [
    "BloodGroup",
    "CurrentUnits",
    "Status",
    "RestockedUnits",
    "DispatchedUnits",
    "NetDelta",
    "IsStale",
  ];

  const rows = report.availabilityTrends.map((t) => [
    t.bloodGroup,
    String(t.currentUnits),
    t.status,
    String(t.restockedUnits),
    String(t.dispatchedUnits),
    String(t.netDelta),
    t.isStale ? "STALE" : "FRESH",
  ]);

  return [headers, ...rows].map((row) => row.join(",")).join("\n");
}
