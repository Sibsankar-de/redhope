import {
  BLOOD_GROUP_LABELS,
  type AiInsight,
  type AiInsightsResponse,
  type AiMessage,
  type AiQueryCategory,
  type AiStructuredBlock,
  type BloodGroup,
  type BloodInventoryItem,
} from "@/domain/types";

export interface BackendOrgInventoryInsightsResponse {
  organization: {
    id: string;
    name: string;
    city: string;
    verificationStatus: string;
  };
  availabilitySummary: {
    totalUnits: number;
    availableGroups: number;
    lowGroups: number;
    criticalGroups: number;
    outOfStockGroups: number;
    items: BloodInventoryItem[];
  };
  shortageInsights: Array<{
    bloodGroup: BloodGroup;
    label: string;
    unitsAvailable: number;
    status: string;
    localDemandUnits: number;
    deficitEstimate: number;
  }>;
  expiryInsights: Array<{
    bloodGroup: BloodGroup;
    label: string;
    unitsAvailable: number;
    daysSinceUpdate: number;
    hasRecentOutflow: boolean;
    riskLevel: "HIGH" | "MODERATE";
    recommendation: string;
  }>;
  summary: string;
  disclaimer: string;
}

export interface BackendOrgOperationalSummaryResponse {
  organization: {
    id: string;
    name: string;
    verificationStatus: string;
  };
  requestSummary: {
    totalRequests: number;
    openRequests: number;
    fulfilledRequests: number;
    criticalOpenRequests: number;
    fulfilmentRatePercent: number;
  };
  donationSummary: {
    totalDonations: number;
    totalUnitsDonated: number;
    recentDonationsLast30Days: number;
    unverifiedDonations: number;
  };
  campSummary: {
    totalCamps: number;
    activeOrUpcomingCamps: number;
    totalRegistrations: number;
    convertedDonations: number;
  };
  workflowAssistance: Array<{
    priority: "HIGH" | "MEDIUM" | "LOW";
    title: string;
    action: string;
  }>;
  summary: string;
  disclaimer: string;
}

export interface BackendOrgQueryResponse {
  conversationId: string;
  intent: string;
  language: string;
  answer: string;
  data: Record<string, unknown>;
  disclaimer: string;
}

const INTENT_TO_CATEGORY: Record<string, AiQueryCategory> = {
  ORG_INVENTORY_QUERY: "INVENTORY",
  ORG_SHORTAGE_INSIGHTS: "SHORTAGE",
  ORG_EXPIRY_INSIGHTS: "EXPIRY",
  ORG_REQUEST_SUMMARY: "REQUESTS",
  ORG_DONATION_SUMMARY: "DONATIONS",
  ORG_CAMP_SUMMARY: "CAMPS",
  ORG_WORKFLOW_HELP: "WORKFLOW",
};

export function mapBackendInsightsToResponse(
  inv: BackendOrgInventoryInsightsResponse,
  ops: BackendOrgOperationalSummaryResponse,
): AiInsightsResponse {
  const criticalOrOutGroups = inv.availabilitySummary.items
    .filter((i) => i.status === "CRITICAL" || i.status === "OUT_OF_STOCK")
    .map((i) => i.bloodGroup);
  const lowGroups = inv.availabilitySummary.items
    .filter((i) => i.status === "LOW")
    .map((i) => i.bloodGroup);
  const expiryWatchGroups = inv.expiryInsights.map((e) => e.bloodGroup);

  const insights: AiInsight[] = [];

  if (criticalOrOutGroups.length > 0 || lowGroups.length > 0) {
    const affected = [...criticalOrOutGroups, ...lowGroups];
    const labels = affected.map((g) => BLOOD_GROUP_LABELS[g]).join(", ");
    insights.push({
      id: "backend-insight-shortage",
      category: "SHORTAGE",
      title:
        criticalOrOutGroups.length > 0
          ? "Critical Inventory Shortages"
          : "Low Stock Watch",
      summary: `${labels} ${affected.length === 1 ? "is" : "are"} below healthy stock thresholds.`,
      severity: criticalOrOutGroups.length > 0 ? "CRITICAL" : "WARN",
      metricLabel: "Affected Groups",
      metricValue: `${affected.length} / 8`,
      recommendedAction:
        "Restock affected blood groups or launch a targeted donor campaign.",
      actionHref: "/inventory",
      actionLabel: "Review Inventory",
    });
  } else {
    insights.push({
      id: "backend-insight-inventory-ok",
      category: "INVENTORY",
      title: "Balanced Blood Supply",
      summary: inv.summary,
      severity: "OK",
      metricLabel: "Total Units",
      metricValue: String(inv.availabilitySummary.totalUnits),
      recommendedAction: "Maintain routine inventory audits.",
      actionHref: "/inventory",
      actionLabel: "Open Inventory",
    });
  }

  if (inv.expiryInsights.length > 0) {
    const hasHigh = inv.expiryInsights.some((e) => e.riskLevel === "HIGH");
    const maxDays = Math.max(
      ...inv.expiryInsights.map((e) => e.daysSinceUpdate),
    );
    insights.push({
      id: "backend-insight-expiry",
      category: "EXPIRY",
      title: "Shelf-Life & Rotation Watch",
      summary: `${inv.expiryInsights.map((e) => `${e.label} (${e.daysSinceUpdate}d)`).join(", ")} flagged for rotation/expiry review.`,
      severity: hasHigh ? "CRITICAL" : "WARN",
      metricLabel: "Oldest Update",
      metricValue: `${maxDays} days`,
      recommendedAction:
        inv.expiryInsights[0]?.recommendation ??
        "Verify component expiry dates and prioritize FIFO dispatch.",
      actionHref: "/inventory",
      actionLabel: "Audit Stock Age",
    });
  } else {
    insights.push({
      id: "backend-insight-expiry-ok",
      category: "EXPIRY",
      title: "Active Stock Rotation",
      summary:
        "All stocked blood groups show recent updates and healthy turnover.",
      severity: "OK",
      metricLabel: "Aging Groups",
      metricValue: "0",
      recommendedAction: "Continue logging stock movements in inventory.",
      actionHref: "/inventory",
      actionLabel: "View History",
    });
  }

  insights.push({
    id: "backend-insight-requests",
    category: "REQUESTS",
    title:
      ops.requestSummary.criticalOpenRequests > 0
        ? "Urgent Blood Requests Pending"
        : "Blood Request Queue",
    summary: `${ops.requestSummary.openRequests} open request(s) (${ops.requestSummary.criticalOpenRequests} critical), ${ops.requestSummary.fulfilmentRatePercent}% fulfilment rate.`,
    severity:
      ops.requestSummary.criticalOpenRequests > 0
        ? "CRITICAL"
        : ops.requestSummary.openRequests > 0
          ? "INFO"
          : "OK",
    metricLabel: "Critical Open",
    metricValue: String(ops.requestSummary.criticalOpenRequests),
    recommendedAction:
      "Respond with available units or coordinate matching donors.",
    actionHref: "/requests",
    actionLabel: "Open Request Desk",
  });

  insights.push({
    id: "backend-insight-camps",
    category: "CAMPS",
    title: "Camps & Donation Pulse",
    summary: `${ops.campSummary.activeOrUpcomingCamps} active/upcoming camp(s), ${ops.campSummary.totalRegistrations} registrations, and ${ops.donationSummary.totalUnitsDonated} total units donated.`,
    severity: "INFO",
    metricLabel: "Active Camps",
    metricValue: String(ops.campSummary.activeOrUpcomingCamps),
    recommendedAction: "Manage camp check-ins or verify pending donations.",
    actionHref: "/camps",
    actionLabel: "Manage Camps",
  });

  return {
    insights,
    summary: {
      organizationName: inv.organization.name,
      totalUnitsAvailable: inv.availabilitySummary.totalUnits,
      criticalOrOutGroups,
      lowGroups,
      expiryWatchGroups,
      openRequestsCount: ops.requestSummary.openRequests,
      urgentRequestsCount: ops.requestSummary.criticalOpenRequests,
      eligibleDonorsCount: ops.donationSummary.recentDonationsLast30Days,
      upcomingCampsCount: ops.campSummary.activeOrUpcomingCamps,
      recentDonationsCount: ops.donationSummary.totalDonations,
      generatedAt: new Date().toISOString(),
    },
  };
}

export function mapBackendQueryToMessage(
  res: BackendOrgQueryResponse,
): AiMessage {
  const category = INTENT_TO_CATEGORY[res.intent] ?? "GENERAL";
  const blocks: AiStructuredBlock[] = [];
  const data = res.data as Partial<
    BackendOrgInventoryInsightsResponse & BackendOrgOperationalSummaryResponse
  >;

  if (data.availabilitySummary) {
    blocks.push({
      type: "metrics",
      title: "Inventory Availability",
      items: [
        {
          label: "Total Units",
          value: String(data.availabilitySummary.totalUnits),
          tone: data.availabilitySummary.totalUnits > 0 ? "OK" : "CRITICAL",
        },
        {
          label: "Healthy Groups",
          value: String(data.availabilitySummary.availableGroups),
          tone: "OK",
        },
        {
          label: "Low Groups",
          value: String(data.availabilitySummary.lowGroups),
          tone: data.availabilitySummary.lowGroups > 0 ? "WARN" : "OK",
        },
        {
          label: "Critical / Out",
          value: String(
            data.availabilitySummary.criticalGroups +
              data.availabilitySummary.outOfStockGroups,
          ),
          tone:
            data.availabilitySummary.criticalGroups +
              data.availabilitySummary.outOfStockGroups >
            0
              ? "CRITICAL"
              : "OK",
        },
      ],
    });
  }

  if (category === "SHORTAGE" && data.shortageInsights?.length) {
    blocks.push({
      type: "table",
      title: "Shortage & Deficit Breakdown",
      headers: ["Group", "In Stock", "Status", "Local Demand", "Deficit"],
      rows: data.shortageInsights.map((s) => [
        s.label,
        String(s.unitsAvailable),
        s.status,
        String(s.localDemandUnits),
        String(s.deficitEstimate),
      ]),
    });
  }

  if (category === "EXPIRY" && data.expiryInsights?.length) {
    blocks.push({
      type: "table",
      title: "Expiry & Rotation Watch",
      headers: ["Group", "Units", "Last Updated", "Risk"],
      rows: data.expiryInsights.map((e) => [
        e.label,
        String(e.unitsAvailable),
        `${e.daysSinceUpdate} days`,
        e.riskLevel,
      ]),
    });
  }

  if (data.requestSummary && data.donationSummary && data.campSummary) {
    blocks.push({
      type: "metrics",
      title: "Operational Summary",
      items: [
        {
          label: "Open Requests",
          value: String(data.requestSummary.openRequests),
          tone: data.requestSummary.criticalOpenRequests > 0 ? "CRITICAL" : "INFO",
        },
        {
          label: "Fulfilment Rate",
          value: `${data.requestSummary.fulfilmentRatePercent}%`,
          tone: "OK",
        },
        {
          label: "Units Donated",
          value: String(data.donationSummary.totalUnitsDonated),
          tone: "OK",
        },
        {
          label: "Active Camps",
          value: String(data.campSummary.activeOrUpcomingCamps),
          tone: "INFO",
        },
      ],
    });
  }

  blocks.push({
    type: "workflow_links",
    title: "Recommended Workflows",
    links: [
      { label: "Blood Inventory", href: "/inventory" },
      { label: "Blood Requests", href: "/requests" },
      { label: "Donation Camps", href: "/camps" },
      { label: "Donors & Donations", href: "/donors" },
    ],
  });

  return {
    id: `jyoti-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: "ASSISTANT",
    content: res.answer,
    category,
    timestamp: new Date().toISOString(),
    blocks,
    disclaimer: res.disclaimer,
  };
}
