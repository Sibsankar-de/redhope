import { canDonorDonateTo, getDonorEligibility } from "./blood";
import {
  BLOOD_GROUP_LABELS,
  BLOOD_GROUPS,
  type AiInsight,
  type AiMessage,
  type AiOperationalSnapshot,
  type AiQueryCategory,
  type AiSnapshotSummary,
  type AiStructuredBlock,
  type AiWorkflowShortcut,
  type BloodGroup,
  type BloodInventoryItem,
} from "./types";

export const JYOTI_DISCLAIMER =
  "Jyoti provides operational summaries and decision support from your organization's live records. Always verify clinical suitability, expiry dates, and cross-matching through authorized medical staff.";

export const JYOTI_SUGGESTED_PROMPTS: string[] = [
  "Give me an operational briefing for today",
  "Which blood groups are in shortage or out of stock?",
  "Any expiry or stock rotation risks in inventory?",
  "Summarize open and urgent blood requests",
  "How many O- units do we have and can we meet demand?",
  "Summarize recent donation activity and eligible donors",
  "How are our donation camps performing?",
  "What organizational workflows should I prioritize next?",
];

export const JYOTI_WORKFLOW_SHORTCUTS: AiWorkflowShortcut[] = [
  {
    label: "Update Blood Inventory",
    href: "/inventory",
    description: "Adjust unit counts and log stock rotation reasons.",
  },
  {
    label: "Respond to Urgent Requests",
    href: "/requests",
    description: "Offer units or assign eligible donors to open requests.",
  },
  {
    label: "Coordinate Eligible Donors",
    href: "/donors",
    description: "Check 90-day cooldown eligibility and log new donations.",
  },
  {
    label: "Manage Donation Camps",
    href: "/camps",
    description: "Track registrations, donor check-ins, and collected units.",
  },
  {
    label: "Launch Shortage Campaign",
    href: "/campaigns",
    description: "Create targeted outreach for critical blood groups.",
  },
  {
    label: "Export Operational Report",
    href: "/reports",
    description: "Download supply vs. demand and fulfilment summaries.",
  },
];

const RBC_AGING_WARN_DAYS = 21;
const RBC_EXPIRY_CRITICAL_DAYS = 35;

const BLOOD_GROUP_PATTERNS: Array<{ group: BloodGroup; patterns: RegExp[] }> = [
  {
    group: "AB_POS",
    patterns: [/\bab\s*\+/i, /\bab\s*pos(?:itive)?\b/i, /\bab_pos\b/i],
  },
  {
    group: "AB_NEG",
    patterns: [/\bab\s*-/i, /\bab\s*neg(?:ative)?\b/i, /\bab_neg\b/i],
  },
  {
    group: "A_POS",
    patterns: [/(?<![a-z])a\s*\+/i, /\ba\s*pos(?:itive)?\b/i, /\ba_pos\b/i],
  },
  {
    group: "A_NEG",
    patterns: [/(?<![a-z])a\s*-/i, /\ba\s*neg(?:ative)?\b/i, /\ba_neg\b/i],
  },
  {
    group: "B_POS",
    patterns: [/(?<![a-z])b\s*\+/i, /\bb\s*pos(?:itive)?\b/i, /\bb_pos\b/i],
  },
  {
    group: "B_NEG",
    patterns: [/(?<![a-z])b\s*-/i, /\bb\s*neg(?:ative)?\b/i, /\bb_neg\b/i],
  },
  {
    group: "O_POS",
    patterns: [/(?<![a-z])o\s*\+/i, /\bo\s*pos(?:itive)?\b/i, /\bo_pos\b/i],
  },
  {
    group: "O_NEG",
    patterns: [/(?<![a-z])o\s*-/i, /\bo\s*neg(?:ative)?\b/i, /\bo_neg\b/i],
  },
];

function daysSince(isoDate: string, now: Date): number {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 0;
  return Math.max(
    0,
    Math.floor((now.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24)),
  );
}

function getExpiryRiskItems(
  inventory: BloodInventoryItem[],
  now: Date,
): Array<{
  item: BloodInventoryItem;
  daysSinceUpdate: number;
  level: "CRITICAL" | "WARN";
}> {
  const results: Array<{
    item: BloodInventoryItem;
    daysSinceUpdate: number;
    level: "CRITICAL" | "WARN";
  }> = [];

  for (const item of inventory) {
    if (item.unitsAvailable <= 0) continue;
    const age = daysSince(item.updatedAt, now);
    if (age >= RBC_EXPIRY_CRITICAL_DAYS) {
      results.push({ item, daysSinceUpdate: age, level: "CRITICAL" });
    } else if (age >= RBC_AGING_WARN_DAYS) {
      results.push({ item, daysSinceUpdate: age, level: "WARN" });
    }
  }

  return results.sort((a, b) => b.daysSinceUpdate - a.daysSinceUpdate);
}

export function parseBloodGroupFromQuery(query: string): BloodGroup | null {
  for (const entry of BLOOD_GROUP_PATTERNS) {
    if (entry.patterns.some((re) => re.test(query))) {
      return entry.group;
    }
  }
  return null;
}

export function classifyAiQuery(query: string): AiQueryCategory {
  const q = query.toLowerCase();

  if (/(expir|shelf|aging|stale|rotat|old stock|discard)/i.test(q)) {
    return "EXPIRY";
  }
  if (/(shortage|low|critical|out of stock|deficit|scarc|empty|need restock)/i.test(q)) {
    return "SHORTAGE";
  }
  if (/(camp|drive|check-?in|registration)/i.test(q)) {
    return "CAMPS";
  }
  if (/(donat|donor|eligib|cooldown|pledge)/i.test(q)) {
    return "DONATIONS";
  }
  if (/(request|urgent|patient|hospital|fulfil|emergency|demand)/i.test(q)) {
    return "REQUESTS";
  }
  if (/(workflow|how do i|how to|guide|step|priorit|next action|help)/i.test(q)) {
    return "WORKFLOW";
  }
  if (/(inventory|stock|unit|availab|blood|o-|o\+|a-|a\+|b-|b\+|ab-|ab\+)/i.test(q)) {
    return "INVENTORY";
  }
  return "GENERAL";
}

export function buildOperationalSnapshotSummary(
  snapshot: AiOperationalSnapshot,
  now: Date = new Date(),
): AiSnapshotSummary {
  const totalUnitsAvailable = snapshot.inventory.reduce(
    (sum, item) => sum + item.unitsAvailable,
    0,
  );
  const criticalOrOutGroups = snapshot.inventory
    .filter((i) => i.status === "CRITICAL" || i.status === "OUT_OF_STOCK")
    .map((i) => i.bloodGroup);
  const lowGroups = snapshot.inventory
    .filter((i) => i.status === "LOW")
    .map((i) => i.bloodGroup);
  const expiryWatchGroups = getExpiryRiskItems(snapshot.inventory, now).map(
    (entry) => entry.item.bloodGroup,
  );

  const openRequests = snapshot.requests.filter(
    (r) => r.status === "OPEN" || r.status === "PARTIALLY_FULFILLED",
  );
  const urgentRequests = openRequests.filter(
    (r) => r.urgency === "CRITICAL" || r.urgency === "HIGH",
  );

  const eligibleDonorsCount = snapshot.donors.filter(
    (d) =>
      d.isAvailable && getDonorEligibility(d.lastDonationDate, now).eligible,
  ).length;

  const upcomingCampsCount = snapshot.camps.filter(
    (c) => c.status === "UPCOMING" || c.status === "ONGOING",
  ).length;

  return {
    organizationName: snapshot.organizationName,
    totalUnitsAvailable,
    criticalOrOutGroups,
    lowGroups,
    expiryWatchGroups,
    openRequestsCount: openRequests.length,
    urgentRequestsCount: urgentRequests.length,
    eligibleDonorsCount,
    upcomingCampsCount,
    recentDonationsCount: snapshot.donations.length,
    generatedAt: now.toISOString(),
  };
}

export function generateOperationalInsights(
  snapshot: AiOperationalSnapshot,
  now: Date = new Date(),
): AiInsight[] {
  const summary = buildOperationalSnapshotSummary(snapshot, now);
  const insights: AiInsight[] = [];

  if (summary.criticalOrOutGroups.length > 0) {
    const labels = summary.criticalOrOutGroups
      .map((g) => BLOOD_GROUP_LABELS[g])
      .join(", ");
    insights.push({
      id: "insight-shortage-critical",
      category: "SHORTAGE",
      title: "Critical Inventory Shortages",
      summary: `${labels} ${summary.criticalOrOutGroups.length === 1 ? "is" : "are"} currently critical or out of stock.`,
      severity: "CRITICAL",
      metricLabel: "Affected Groups",
      metricValue: `${summary.criticalOrOutGroups.length} / 8`,
      recommendedAction:
        "Restock affected blood groups or launch a targeted donor campaign.",
      actionHref: "/inventory",
      actionLabel: "Review Inventory",
    });
  } else if (summary.lowGroups.length > 0) {
    const labels = summary.lowGroups
      .map((g) => BLOOD_GROUP_LABELS[g])
      .join(", ");
    insights.push({
      id: "insight-shortage-low",
      category: "SHORTAGE",
      title: "Low Stock Watch",
      summary: `${labels} ${summary.lowGroups.length === 1 ? "is" : "are"} running low and may drop below buffer if urgent requests arrive.`,
      severity: "WARN",
      metricLabel: "Low Groups",
      metricValue: `${summary.lowGroups.length} / 8`,
      recommendedAction:
        "Contact eligible matching donors or schedule replenishment.",
      actionHref: "/donors",
      actionLabel: "View Eligible Donors",
    });
  } else {
    insights.push({
      id: "insight-inventory-healthy",
      category: "INVENTORY",
      title: "Balanced Blood Supply",
      summary: `All 8 blood groups are above low thresholds with ${summary.totalUnitsAvailable} total units available.`,
      severity: "OK",
      metricLabel: "Total Units",
      metricValue: String(summary.totalUnitsAvailable),
      recommendedAction: "Maintain routine inventory audits.",
      actionHref: "/inventory",
      actionLabel: "Open Inventory",
    });
  }

  const expiryRisks = getExpiryRiskItems(snapshot.inventory, now);
  if (expiryRisks.length > 0) {
    const top = expiryRisks[0];
    const groupsText = expiryRisks
      .map((e) => `${BLOOD_GROUP_LABELS[e.item.bloodGroup]} (${e.daysSinceUpdate}d)`)
      .join(", ");
    insights.push({
      id: "insight-expiry-watch",
      category: "EXPIRY",
      title: "Shelf-Life & Rotation Watch",
      summary: `${groupsText} ${expiryRisks.length === 1 ? "has" : "have"} not been rotated in ${RBC_AGING_WARN_DAYS}+ days. Verify physical bag expiry dates.`,
      severity: top.level === "CRITICAL" ? "CRITICAL" : "WARN",
      metricLabel: "Oldest Update",
      metricValue: `${top.daysSinceUpdate} days`,
      recommendedAction:
        "Prioritize FIFO dispatch for aging units and update stock logs.",
      actionHref: "/inventory",
      actionLabel: "Audit Stock Age",
    });
  } else {
    insights.push({
      id: "insight-expiry-clear",
      category: "EXPIRY",
      title: "Active Stock Rotation",
      summary:
        "All stocked blood groups were updated within the 21-day freshness window.",
      severity: "OK",
      metricLabel: "Aging Groups",
      metricValue: "0",
      recommendedAction: "Continue logging stock movements in inventory.",
      actionHref: "/inventory",
      actionLabel: "View History",
    });
  }

  if (summary.urgentRequestsCount > 0) {
    insights.push({
      id: "insight-urgent-requests",
      category: "REQUESTS",
      title: "Urgent Blood Requests Pending",
      summary: `${summary.urgentRequestsCount} high/critical urgency ${summary.urgentRequestsCount === 1 ? "request requires" : "requests require"} immediate coordination out of ${summary.openRequestsCount} open requests.`,
      severity: "CRITICAL",
      metricLabel: "Urgent Open",
      metricValue: String(summary.urgentRequestsCount),
      recommendedAction:
        "Respond with available units or assign compatible donors.",
      actionHref: "/requests",
      actionLabel: "Open Request Desk",
    });
  } else {
    insights.push({
      id: "insight-requests-stable",
      category: "REQUESTS",
      title: "Request Queue Under Control",
      summary: `${summary.openRequestsCount} open blood ${summary.openRequestsCount === 1 ? "request" : "requests"} in queue with no critical backlog.`,
      severity: summary.openRequestsCount > 0 ? "INFO" : "OK",
      metricLabel: "Open Requests",
      metricValue: String(summary.openRequestsCount),
      recommendedAction: "Monitor incoming requests for fulfilment updates.",
      actionHref: "/requests",
      actionLabel: "View Requests",
    });
  }

  const activeCamps = snapshot.camps.filter(
    (c) => c.status === "UPCOMING" || c.status === "ONGOING",
  );
  const totalTarget = activeCamps.reduce((sum, c) => sum + c.targetUnits, 0);
  const totalRegistered = activeCamps.reduce(
    (sum, c) => sum + c.registeredCount,
    0,
  );
  insights.push({
    id: "insight-camps-donations",
    category: "CAMPS",
    title: "Camps & Donor Mobilization",
    summary:
      activeCamps.length > 0
        ? `${activeCamps.length} active/upcoming camp(s) with ${totalRegistered} registrations targeting ${totalTarget} units. ${summary.eligibleDonorsCount} donors are currently eligible.`
        : `${summary.eligibleDonorsCount} eligible donors available and ${summary.recentDonationsCount} donation records logged.`,
    severity: "INFO",
    metricLabel: "Eligible Donors",
    metricValue: String(summary.eligibleDonorsCount),
    recommendedAction:
      activeCamps.length > 0
        ? "Manage donor check-ins and camp targets."
        : "Schedule a new donation camp or outreach campaign.",
    actionHref: "/camps",
    actionLabel: "Manage Camps",
  });

  return insights;
}

function createAssistantMessage(
  category: AiQueryCategory,
  content: string,
  blocks: AiStructuredBlock[],
  now: Date,
): AiMessage {
  return {
    id: `jyoti-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    role: "ASSISTANT",
    content,
    category,
    timestamp: now.toISOString(),
    blocks,
    disclaimer: JYOTI_DISCLAIMER,
  };
}

function buildInventoryAnswer(
  query: string,
  snapshot: AiOperationalSnapshot,
  now: Date,
): AiMessage {
  const targetGroup = parseBloodGroupFromQuery(query);

  if (targetGroup) {
    const item = snapshot.inventory.find((i) => i.bloodGroup === targetGroup);
    const units = item?.unitsAvailable ?? 0;
    const status = item?.status ?? "OUT_OF_STOCK";
    const openDemand = snapshot.requests
      .filter(
        (r) =>
          (r.status === "OPEN" || r.status === "PARTIALLY_FULFILLED") &&
          r.bloodGroup === targetGroup,
      )
      .reduce((sum, r) => sum + r.unitsRequired, 0);
    const compatibleUnits = snapshot.inventory
      .filter((i) => canDonorDonateTo(i.bloodGroup, targetGroup))
      .reduce((sum, i) => sum + i.unitsAvailable, 0);
    const eligibleDonors = snapshot.donors.filter(
      (d) =>
        d.isAvailable &&
        canDonorDonateTo(d.bloodGroup, targetGroup) &&
        getDonorEligibility(d.lastDonationDate, now).eligible,
    ).length;

    const label = BLOOD_GROUP_LABELS[targetGroup];
    const netBalance = units - openDemand;
    const content =
      netBalance >= 0
        ? `${label} currently has ${units} unit(s) (${status}), which covers the ${openDemand} unit(s) of open ${label} demand. Including compatible donor groups, ${compatibleUnits} total units are clinically compatible.`
        : `${label} currently has ${units} unit(s) (${status}) against ${openDemand} unit(s) of open demand—a direct deficit of ${Math.abs(netBalance)} unit(s). ${compatibleUnits} compatible units and ${eligibleDonors} eligible compatible donors are available.`;

    return createAssistantMessage(
      "INVENTORY",
      content,
      [
        {
          type: "metrics",
          title: `${label} Supply & Demand`,
          items: [
            {
              label: `${label} In Stock`,
              value: `${units} units`,
              tone:
                status === "OUT_OF_STOCK" || status === "CRITICAL"
                  ? "CRITICAL"
                  : status === "LOW"
                    ? "WARN"
                    : "OK",
            },
            {
              label: "Open Demand",
              value: `${openDemand} units`,
              tone: openDemand > units ? "CRITICAL" : "INFO",
            },
            {
              label: "Compatible Stock",
              value: `${compatibleUnits} units`,
              tone: "INFO",
            },
            {
              label: "Eligible Donors",
              value: String(eligibleDonors),
              tone: "OK",
            },
          ],
        },
        {
          type: "workflow_links",
          title: "Recommended Actions",
          links: [
            { label: `Update ${label} Stock`, href: "/inventory" },
            { label: "Respond to Open Requests", href: "/requests" },
            { label: "Coordinate Compatible Donors", href: "/donors" },
          ],
        },
      ],
      now,
    );
  }

  const summary = buildOperationalSnapshotSummary(snapshot, now);
  const rows = BLOOD_GROUPS.map((group) => {
    const item = snapshot.inventory.find((i) => i.bloodGroup === group);
    const openDemand = snapshot.requests
      .filter(
        (r) =>
          (r.status === "OPEN" || r.status === "PARTIALLY_FULFILLED") &&
          r.bloodGroup === group,
      )
      .reduce((sum, r) => sum + r.unitsRequired, 0);
    return [
      BLOOD_GROUP_LABELS[group],
      String(item?.unitsAvailable ?? 0),
      item?.status ?? "OUT_OF_STOCK",
      String(openDemand),
      item ? `${daysSince(item.updatedAt, now)}d ago` : "—",
    ];
  });

  return createAssistantMessage(
    "INVENTORY",
    `${snapshot.organizationName} holds ${summary.totalUnitsAvailable} total blood units across 8 groups. ${summary.criticalOrOutGroups.length} group(s) are critical/out of stock and ${summary.lowGroups.length} group(s) are low.`,
    [
      {
        type: "table",
        title: "Blood Availability Summary",
        headers: ["Group", "Units", "Status", "Open Demand", "Updated"],
        rows,
      },
      {
        type: "workflow_links",
        title: "Inventory Workflows",
        links: [
          { label: "Adjust Stock Levels", href: "/inventory" },
          { label: "Export Inventory Report", href: "/reports" },
        ],
      },
    ],
    now,
  );
}

function buildShortageAnswer(
  snapshot: AiOperationalSnapshot,
  now: Date,
): AiMessage {
  const shortageItems = snapshot.inventory.filter(
    (i) =>
      i.status === "OUT_OF_STOCK" ||
      i.status === "CRITICAL" ||
      i.status === "LOW",
  );

  if (shortageItems.length === 0) {
    return createAssistantMessage(
      "SHORTAGE",
      "No blood groups are currently flagged as low, critical, or out of stock. All 8 groups are within healthy operating buffers.",
      [
        {
          type: "workflow_links",
          title: "Proactive Readiness",
          links: [
            { label: "View Full Inventory", href: "/inventory" },
            { label: "Plan Upcoming Camp", href: "/camps" },
          ],
        },
      ],
      now,
    );
  }

  const rows = shortageItems.map((item) => {
    const demand = snapshot.requests
      .filter(
        (r) =>
          (r.status === "OPEN" || r.status === "PARTIALLY_FULFILLED") &&
          r.bloodGroup === item.bloodGroup,
      )
      .reduce((sum, r) => sum + r.unitsRequired, 0);
    const eligible = snapshot.donors.filter(
      (d) =>
        d.isAvailable &&
        d.bloodGroup === item.bloodGroup &&
        getDonorEligibility(d.lastDonationDate, now).eligible,
    ).length;

    return [
      BLOOD_GROUP_LABELS[item.bloodGroup],
      String(item.unitsAvailable),
      item.status,
      String(demand),
      String(eligible),
    ];
  });

  const criticalLabels = shortageItems
    .filter((i) => i.status === "OUT_OF_STOCK" || i.status === "CRITICAL")
    .map((i) => BLOOD_GROUP_LABELS[i.bloodGroup]);

  const content =
    criticalLabels.length > 0
      ? `Immediate attention needed for ${criticalLabels.join(", ")}. ${shortageItems.length} blood group(s) are below healthy thresholds.`
      : `${shortageItems.length} blood group(s) are currently marked LOW. Replenishment is recommended before urgent requests spike.`;

  return createAssistantMessage(
    "SHORTAGE",
    content,
    [
      {
        type: "table",
        title: "Shortage & Deficit Breakdown",
        headers: ["Group", "In Stock", "Status", "Open Demand", "Eligible Donors"],
        rows,
      },
      {
        type: "workflow_links",
        title: "Recommended Shortage Workflows",
        links: [
          { label: "Update Stock Counts", href: "/inventory" },
          { label: "Launch Targeted Campaign", href: "/campaigns" },
          { label: "Mobilize Eligible Donors", href: "/donors" },
        ],
      },
    ],
    now,
  );
}

function buildExpiryAnswer(
  snapshot: AiOperationalSnapshot,
  now: Date,
): AiMessage {
  const risks = getExpiryRiskItems(snapshot.inventory, now);

  if (risks.length === 0) {
    return createAssistantMessage(
      "EXPIRY",
      "No aging or expiry-watch inventory groups detected. Every stocked blood group has been updated within the last 21 days.",
      [
        {
          type: "metrics",
          title: "Shelf-Life Hygiene",
          items: [
            { label: "Critical Watch (35d+)", value: "0 groups", tone: "OK" },
            { label: "Aging Watch (21d+)", value: "0 groups", tone: "OK" },
          ],
        },
        {
          type: "workflow_links",
          title: "Stock Rotation",
          links: [{ label: "Audit Inventory History", href: "/inventory" }],
        },
      ],
      now,
    );
  }

  const rows = risks.map((r) => [
    BLOOD_GROUP_LABELS[r.item.bloodGroup],
    String(r.item.unitsAvailable),
    `${r.daysSinceUpdate} days`,
    r.level === "CRITICAL" ? "Critical (35d+)" : "Aging (21d+)",
  ]);

  return createAssistantMessage(
    "EXPIRY",
    `Found ${risks.length} stocked blood group(s) without rotation updates in ${RBC_AGING_WARN_DAYS}+ days. Prioritize FIFO dispatch and verify physical bag expiry labels.`,
    [
      {
        type: "table",
        title: "Advisory Shelf-Life Watch (Based on Last Rotation)",
        headers: ["Group", "Units", "Last Updated", "Risk Level"],
        rows,
      },
      {
        type: "workflow_links",
        title: "Rotation Workflows",
        links: [
          { label: "Log Stock Rotation", href: "/inventory" },
          { label: "Match Against Open Requests", href: "/requests" },
        ],
      },
    ],
    now,
  );
}

function buildRequestsAnswer(
  snapshot: AiOperationalSnapshot,
  now: Date,
): AiMessage {
  const open = snapshot.requests.filter(
    (r) => r.status === "OPEN" || r.status === "PARTIALLY_FULFILLED",
  );
  const critical = open.filter((r) => r.urgency === "CRITICAL");
  const high = open.filter((r) => r.urgency === "HIGH");
  const totalUnitsNeeded = open.reduce((sum, r) => sum + r.unitsRequired, 0);

  const rows = open.slice(0, 6).map((r) => {
    const stock =
      snapshot.inventory.find((i) => i.bloodGroup === r.bloodGroup)
        ?.unitsAvailable ?? 0;
    return [
      r.patientName,
      BLOOD_GROUP_LABELS[r.bloodGroup],
      String(r.unitsRequired),
      r.urgency,
      `${stock} avail`,
    ];
  });

  const blocks: AiStructuredBlock[] = [
    {
      type: "metrics",
      title: "Blood Request Queue",
      items: [
        {
          label: "Open / Partial",
          value: String(open.length),
          tone: open.length > 0 ? "INFO" : "OK",
        },
        {
          label: "Critical Urgency",
          value: String(critical.length),
          tone: critical.length > 0 ? "CRITICAL" : "OK",
        },
        {
          label: "High Urgency",
          value: String(high.length),
          tone: high.length > 0 ? "WARN" : "OK",
        },
        { label: "Units Requested", value: String(totalUnitsNeeded), tone: "INFO" },
      ],
    },
  ];

  if (rows.length > 0) {
    blocks.push({
      type: "table",
      title: "Active Requests Requiring Coordination",
      headers: ["Patient", "Group", "Units", "Urgency", "Org Stock"],
      rows,
    });
  }

  blocks.push({
    type: "workflow_links",
    title: "Request Coordination",
    links: [
      { label: "Open Request Desk", href: "/requests" },
      { label: "Assign Eligible Donors", href: "/donors" },
    ],
  });

  return createAssistantMessage(
    "REQUESTS",
    open.length > 0
      ? `There are ${open.length} open/partially fulfilled blood request(s) needing ${totalUnitsNeeded} total units (${critical.length} critical, ${high.length} high urgency).`
      : "There are currently no open blood requests in the queue.",
    blocks,
    now,
  );
}

function buildDonationsAnswer(
  snapshot: AiOperationalSnapshot,
  now: Date,
): AiMessage {
  const totalDonations = snapshot.donations.length;
  const totalUnitsCollected = snapshot.donations.reduce(
    (sum, d) => sum + d.units,
    0,
  );
  const eligibleDonors = snapshot.donors.filter(
    (d) =>
      d.isAvailable && getDonorEligibility(d.lastDonationDate, now).eligible,
  );
  const cooldownDonors = snapshot.donors.filter(
    (d) => !getDonorEligibility(d.lastDonationDate, now).eligible,
  );

  const rows = snapshot.donations.slice(0, 5).map((d) => [
    d.donorName,
    BLOOD_GROUP_LABELS[d.bloodGroup],
    d.donationType.replace("_", " "),
    String(d.units),
    d.donationDate.slice(0, 10),
  ]);

  const blocks: AiStructuredBlock[] = [
    {
      type: "metrics",
      title: "Donation & Donor Network Summary",
      items: [
        { label: "Logged Donations", value: String(totalDonations), tone: "INFO" },
        {
          label: "Units Collected",
          value: `${totalUnitsCollected} units`,
          tone: "OK",
        },
        {
          label: "Eligible Donors",
          value: String(eligibleDonors.length),
          tone: "OK",
        },
        {
          label: "In 90d Cooldown",
          value: String(cooldownDonors.length),
          tone: "WARN",
        },
      ],
    },
  ];

  if (rows.length > 0) {
    blocks.push({
      type: "table",
      title: "Recent Donation Records",
      headers: ["Donor", "Group", "Type", "Units", "Date"],
      rows,
    });
  }

  blocks.push({
    type: "workflow_links",
    title: "Donor Workflows",
    links: [
      { label: "Manage Donors & Log Donation", href: "/donors" },
      { label: "View Operational Reports", href: "/reports" },
    ],
  });

  return createAssistantMessage(
    "DONATIONS",
    `${totalDonations} donation record(s) logged (${totalUnitsCollected} units collected). Out of ${snapshot.donors.length} registered donors, ${eligibleDonors.length} are currently available and past the 90-day cooldown.`,
    blocks,
    now,
  );
}

function buildCampsAnswer(
  snapshot: AiOperationalSnapshot,
  now: Date,
): AiMessage {
  const active = snapshot.camps.filter(
    (c) => c.status === "UPCOMING" || c.status === "ONGOING",
  );
  const completed = snapshot.camps.filter((c) => c.status === "COMPLETED");
  const totalCollected = snapshot.camps.reduce(
    (sum, c) => sum + c.collectedUnits,
    0,
  );
  const totalRegistered = snapshot.camps.reduce(
    (sum, c) => sum + c.registeredCount,
    0,
  );

  const rows = snapshot.camps.slice(0, 5).map((c) => [
    c.title,
    c.status,
    `${c.registeredCount}/${c.capacity}`,
    `${c.collectedUnits}/${c.targetUnits}`,
    c.city,
  ]);

  const blocks: AiStructuredBlock[] = [
    {
      type: "metrics",
      title: "Donation Camp Performance",
      items: [
        { label: "Active / Upcoming", value: String(active.length), tone: "INFO" },
        { label: "Completed", value: String(completed.length), tone: "OK" },
        { label: "Registrations", value: String(totalRegistered), tone: "INFO" },
        { label: "Units Collected", value: String(totalCollected), tone: "OK" },
      ],
    },
  ];

  if (rows.length > 0) {
    blocks.push({
      type: "table",
      title: "Camp Activity Overview",
      headers: ["Camp", "Status", "Registered", "Collected", "City"],
      rows,
    });
  }

  blocks.push({
    type: "workflow_links",
    title: "Camp Workflows",
    links: [
      { label: "Manage Camps & Check-Ins", href: "/camps" },
      { label: "Coordinate Awareness Campaigns", href: "/campaigns" },
    ],
  });

  return createAssistantMessage(
    "CAMPS",
    `You have ${active.length} active/upcoming camp(s) and ${completed.length} completed camp(s), with ${totalRegistered} total donor registrations and ${totalCollected} units collected.`,
    blocks,
    now,
  );
}

function buildWorkflowAnswer(
  snapshot: AiOperationalSnapshot,
  now: Date,
): AiMessage {
  const summary = buildOperationalSnapshotSummary(snapshot, now);
  const prioritized: AiWorkflowShortcut[] = [];

  if (summary.urgentRequestsCount > 0) {
    prioritized.push({
      label: `1. Respond to ${summary.urgentRequestsCount} Urgent Request(s)`,
      href: "/requests",
      description: "Prioritize critical patient needs and assign compatible donors.",
    });
  }
  if (summary.criticalOrOutGroups.length > 0 || summary.lowGroups.length > 0) {
    prioritized.push({
      label: "2. Replenish Shortages & Launch Targeted Drive",
      href: "/inventory",
      description: "Update stock counts and mobilize donors via Campaigns.",
    });
  }
  if (summary.expiryWatchGroups.length > 0) {
    prioritized.push({
      label: "3. Audit Aging Inventory Batches",
      href: "/inventory",
      description: "Verify physical expiry dates for unrotated stock.",
    });
  }
  if (summary.upcomingCampsCount > 0) {
    prioritized.push({
      label: "4. Prepare Upcoming Camp Check-Ins",
      href: "/camps",
      description: "Confirm donor registrations and camp capacity.",
    });
  }

  const links = prioritized.length > 0 ? prioritized : JYOTI_WORKFLOW_SHORTCUTS;

  return createAssistantMessage(
    "WORKFLOW",
    prioritized.length > 0
      ? "Based on your current inventory, requests, and camp schedule, here are the highest-priority organizational workflows to handle next:"
      : "Your core metrics look balanced. Here are the standard organizational workflows available across RedHope:",
    [
      {
        type: "workflow_links",
        title: "Guided Organizational Workflows",
        links,
      },
    ],
    now,
  );
}

function buildGeneralBriefing(
  snapshot: AiOperationalSnapshot,
  now: Date,
): AiMessage {
  const summary = buildOperationalSnapshotSummary(snapshot, now);
  const criticalText =
    summary.criticalOrOutGroups.length > 0
      ? summary.criticalOrOutGroups.map((g) => BLOOD_GROUP_LABELS[g]).join(", ")
      : "None";

  return createAssistantMessage(
    "GENERAL",
    `Operational briefing for ${snapshot.organizationName}: ${summary.totalUnitsAvailable} units in stock (critical/out: ${criticalText}), ${summary.openRequestsCount} open requests (${summary.urgentRequestsCount} urgent), ${summary.eligibleDonorsCount} eligible donors, and ${summary.upcomingCampsCount} active/upcoming camps.`,
    [
      {
        type: "metrics",
        title: "Daily Operational Pulse",
        items: [
          {
            label: "Total Units",
            value: String(summary.totalUnitsAvailable),
            tone: summary.totalUnitsAvailable > 0 ? "OK" : "CRITICAL",
          },
          {
            label: "Shortage Groups",
            value: String(
              summary.criticalOrOutGroups.length + summary.lowGroups.length,
            ),
            tone:
              summary.criticalOrOutGroups.length > 0
                ? "CRITICAL"
                : summary.lowGroups.length > 0
                  ? "WARN"
                  : "OK",
          },
          {
            label: "Urgent Requests",
            value: String(summary.urgentRequestsCount),
            tone: summary.urgentRequestsCount > 0 ? "CRITICAL" : "OK",
          },
          {
            label: "Expiry Watch",
            value: String(summary.expiryWatchGroups.length),
            tone: summary.expiryWatchGroups.length > 0 ? "WARN" : "OK",
          },
        ],
      },
      {
        type: "workflow_links",
        title: "Quick Actions",
        links: [
          { label: "Inventory & Stock Audit", href: "/inventory" },
          { label: "Blood Request Desk", href: "/requests" },
          { label: "Donor Network", href: "/donors" },
          { label: "Operational Reports", href: "/reports" },
        ],
      },
    ],
    now,
  );
}

export function answerOrganizationalQuery(
  query: string,
  snapshot: AiOperationalSnapshot,
  now: Date = new Date(),
): AiMessage {
  const trimmed = query.trim();
  const category = classifyAiQuery(trimmed);

  switch (category) {
    case "SHORTAGE":
      return buildShortageAnswer(snapshot, now);
    case "EXPIRY":
      return buildExpiryAnswer(snapshot, now);
    case "REQUESTS":
      return buildRequestsAnswer(snapshot, now);
    case "DONATIONS":
      return buildDonationsAnswer(snapshot, now);
    case "CAMPS":
      return buildCampsAnswer(snapshot, now);
    case "WORKFLOW":
      return buildWorkflowAnswer(snapshot, now);
    case "INVENTORY":
      return buildInventoryAnswer(trimmed, snapshot, now);
    case "GENERAL":
    default:
      return buildGeneralBriefing(snapshot, now);
  }
}
