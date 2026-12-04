export const BLOOD_GROUPS = [
  "A_POS",
  "A_NEG",
  "B_POS",
  "B_NEG",
  "AB_POS",
  "AB_NEG",
  "O_POS",
  "O_NEG",
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const BLOOD_GROUP_LABELS: Record<BloodGroup, string> = {
  A_POS: "A+",
  A_NEG: "A-",
  B_POS: "B+",
  B_NEG: "B-",
  AB_POS: "AB+",
  AB_NEG: "AB-",
  O_POS: "O+",
  O_NEG: "O-",
};

export type OrganizationType =
  | "BLOOD_BANK"
  | "HOSPITAL"
  | "NGO"
  | "CLINIC"
  | "OTHER";

export type VerificationStatus =
  | "PENDING"
  | "VERIFIED"
  | "REJECTED"
  | "SUSPENDED";

export type AvailabilityStatus =
  | "AVAILABLE"
  | "LOW"
  | "CRITICAL"
  | "OUT_OF_STOCK";

export type UserRole = "USER" | "ORGANIZATION" | "ADMIN";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  city: string | null;
  state: string | null;
  address: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  user: AuthUser;
  accessToken: string;
}

export interface OrganizationProfile {
  id: string;
  ownerId: string;
  name: string;
  type: OrganizationType;
  description: string | null;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postalCode: string | null;
  licenseNumber: string | null;
  operatingHours: string | null;
  verificationStatus: VerificationStatus;
  verificationNotes: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
  owner?: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    isActive: boolean;
  };
}

export interface OrganizationRegistrationInput {
  email: string;
  password: string;
  name: string;
  phone?: string;
  organizationName: string;
  type: OrganizationType;
  description?: string;
  orgPhone: string;
  orgEmail: string;
  address: string;
  city: string;
  state: string;
  postalCode?: string;
  licenseNumber?: string;
  operatingHours?: string;
}

export interface UpdateOrganizationInput {
  name?: string;
  type?: OrganizationType;
  description?: string | null;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string | null;
  licenseNumber?: string | null;
  operatingHours?: string | null;
}

export interface BloodInventoryItem {
  id: string;
  organizationId: string;
  bloodGroup: BloodGroup;
  unitsAvailable: number;
  status: AvailabilityStatus;
  notes: string | null;
  updatedAt: string;
}

export interface InventoryHistoryEntry {
  id: string;
  organizationId: string;
  bloodGroup: BloodGroup;
  previousUnits: number;
  newUnits: number;
  changeDelta: number;
  previousStatus: AvailabilityStatus;
  newStatus: AvailabilityStatus;
  reason: string | null;
  updatedById: string;
  updatedBy?: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
}

export interface OrganizationDashboard {
  organization: {
    id: string;
    name: string;
    type: OrganizationType;
    verificationStatus: VerificationStatus;
    city: string;
    state: string;
  };
  inventorySummary: {
    totalUnitsAvailable: number;
    lowOrCriticalGroups: BloodGroup[];
    outOfStockGroups: BloodGroup[];
    byBloodGroup: BloodInventoryItem[];
  };
  requestsSummary: {
    openRequestsInPlatform: number;
    targetedOpenRequests: number;
    totalResponsesSubmitted: number;
  };
  donorsSummary: {
    managedDonorsCount: number;
  };
  recentInventoryUpdates: InventoryHistoryEntry[];
}

export interface Donor {
  id: string;
  userId: string | null;
  managedByOrgId: string | null;
  fullName: string;
  phone: string | null;
  email: string | null;
  bloodGroup: BloodGroup;
  age: number | null;
  weightKg: number | null;
  isAvailable: boolean;
  lastDonationDate: string | null;
  city: string | null;
  state: string | null;
  address: string | null;
  medicalNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDonorInput {
  fullName: string;
  bloodGroup: BloodGroup;
  phone?: string;
  email?: string;
  city?: string;
  isAvailable: boolean;
  lastDonationDate?: string;
}

export type RequestUrgency = "CRITICAL" | "HIGH" | "NORMAL";

export type BloodRequestStatus =
  | "OPEN"
  | "ACCEPTED"
  | "PARTIALLY_FULFILLED"
  | "FULFILLED"
  | "CANCELLED";

export type ResponseStatus =
  | "ACCEPTED"
  | "PARTIALLY_FULFILLED"
  | "FULFILLED"
  | "REJECTED";

/** Whether nearby blood banks held enough compatible stock when the request was dispatched. */
export type InventoryMatchStatus =
  | "PENDING"
  | "AVAILABLE"
  | "PARTIAL"
  | "UNAVAILABLE";

/** How far a request routed to an organization has progressed there. */
export type RoutingStatus = "NOTIFIED" | "VIEWED" | "ACCEPTED" | "DECLINED";

export type DonorResponseStatus =
  | "NOTIFIED"
  | "ACCEPTED"
  | "DECLINED"
  | "COMPLETED"
  | "CANCELLED";

export interface BloodRequestResponse {
  id: string;
  requestId: string;
  organizationId: string;
  status: ResponseStatus;
  unitsOffered: number;
  message: string | null;
  createdAt: string;
  updatedAt: string;
  organization?: {
    id: string;
    name: string;
    type: OrganizationType;
    phone: string;
    email: string;
    city: string;
    state: string;
  };
}

export interface BloodRequest {
  id: string;
  requesterId: string;
  targetOrganizationId: string | null;
  patientName: string;
  bloodGroup: BloodGroup;
  unitsRequired: number;
  urgency: RequestUrgency;
  status: BloodRequestStatus;
  hospitalName: string | null;
  address: string;
  city: string;
  state: string;
  contactPhone: string;
  notes: string | null;
  inventoryMatch: InventoryMatchStatus;
  dispatchedAt: string | null;
  createdAt: string;
  updatedAt: string;
  responses: BloodRequestResponse[];
}

export interface RoutedRequest {
  routing: {
    status: RoutingStatus;
    /** Compatible units this organization held when the request reached it. */
    compatibleUnits: number;
    notifiedAt: string;
    respondedAt: string | null;
  };
  request: BloodRequest;
  donors: {
    alerted: number;
    accepted: number;
    completed: number;
    declined: number;
  };
}

export interface DonorResponse {
  id: string;
  status: DonorResponseStatus;
  message: string | null;
  respondedAt: string | null;
  createdAt: string;
  donor: {
    fullName: string;
    bloodGroup: BloodGroup;
    city: string | null;
    /** Shared only once the donor has agreed to help. */
    phone: string | null;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export type DonorCoordinationStatus =
  | "INVITED"
  | "CONFIRMED"
  | "COMPLETED"
  | "DECLINED";

export interface DonorCoordination {
  id: string;
  requestId: string;
  donorId: string;
  donorName: string;
  donorBloodGroup: BloodGroup;
  donorPhone: string | null;
  donorCity: string | null;
  status: DonorCoordinationStatus;
  notes: string | null;
  invitedAt: string;
  updatedAt: string;
}

export type CoordinationAuthorRole = "ORGANIZATION" | "COORDINATOR" | "REQUESTER";

export interface RequestCoordinationNote {
  id: string;
  requestId: string;
  authorName: string;
  authorRole: CoordinationAuthorRole;
  message: string;
  createdAt: string;
}

export type DonationType =
  | "WHOLE_BLOOD"
  | "PLATELETS"
  | "PLASMA"
  | "DOUBLE_RED";

export interface DonationRecord {
  id: string;
  organizationId: string;
  donorId: string | null;
  donorName: string;
  bloodGroup: BloodGroup;
  donationType: DonationType;
  units: number;
  donationDate: string;
  campId: string | null;
  campTitle: string | null;
  requestId: string | null;
  verifiedBy: string;
  notes: string | null;
  createdAt: string;
}

export interface CreateDonationRecordInput {
  donorId?: string | null;
  donorName: string;
  bloodGroup: BloodGroup;
  donationType: DonationType;
  units: number;
  donationDate: string;
  campId?: string | null;
  campTitle?: string | null;
  requestId?: string | null;
  verifiedBy: string;
  notes?: string;
}

export type CampStatus =
  | "DRAFT"
  | "UPCOMING"
  | "ONGOING"
  | "COMPLETED"
  | "CANCELLED";

export interface DonationCamp {
  id: string;
  organizationId: string;
  title: string;
  description: string | null;
  venue: string;
  address: string;
  city: string;
  state: string;
  startDate: string;
  endDate: string;
  targetUnits: number;
  capacity: number;
  status: CampStatus;
  registeredCount: number;
  collectedUnits: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCampInput {
  title: string;
  description?: string;
  venue: string;
  address: string;
  city: string;
  state: string;
  startDate: string;
  endDate: string;
  targetUnits: number;
  capacity: number;
  status?: CampStatus;
}

export type UpdateCampInput = Partial<CreateCampInput>;

export type CampRegistrationStatus =
  | "REGISTERED"
  | "CHECKED_IN"
  | "DONATED"
  | "CANCELLED"
  | "NO_SHOW";

export interface CampRegistration {
  id: string;
  campId: string;
  donorId: string | null;
  donorName: string;
  bloodGroup: BloodGroup;
  phone: string;
  email: string | null;
  status: CampRegistrationStatus;
  unitsDonated: number;
  checkedInAt: string | null;
  notes: string | null;
  createdAt: string;
}

export interface CreateCampRegistrationInput {
  campId: string;
  donorId?: string | null;
  donorName: string;
  bloodGroup: BloodGroup;
  phone: string;
  email?: string;
  notes?: string;
}

export type CampaignStatus = "PLANNED" | "ACTIVE" | "PAUSED" | "COMPLETED";

export interface Campaign {
  id: string;
  organizationId: string;
  title: string;
  summary: string;
  targetBloodGroups: BloodGroup[];
  targetUnits: number;
  achievedUnits: number;
  city: string;
  state: string;
  startDate: string;
  endDate: string;
  status: CampaignStatus;
  channels: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCampaignInput {
  title: string;
  summary: string;
  targetBloodGroups: BloodGroup[];
  targetUnits: number;
  city: string;
  state: string;
  startDate: string;
  endDate: string;
  status?: CampaignStatus;
  channels: string[];
}

export type UpdateCampaignInput = Partial<CreateCampaignInput> & {
  achievedUnits?: number;
};

export type StaffRole =
  | "ORG_ADMIN"
  | "COORDINATOR"
  | "INVENTORY_MANAGER"
  | "CAMP_MANAGER"
  | "STAFF_VIEWER";

export type PermissionKey =
  | "manage_inventory"
  | "manage_requests"
  | "coordinate_donors"
  | "manage_donations"
  | "manage_camps"
  | "manage_campaigns"
  | "manage_staff"
  | "view_reports"
  | "manage_profile";

export interface StaffMember {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  phone: string | null;
  role: StaffRole;
  isActive: boolean;
  lastActiveAt: string | null;
  createdAt: string;
}

export interface CreateStaffInput {
  name: string;
  email: string;
  phone?: string;
  role: StaffRole;
}

export interface UpdateStaffInput {
  role?: StaffRole;
  isActive?: boolean;
}

export type RolePermissionMatrix = Record<StaffRole, PermissionKey[]>;

export type AiQueryCategory =
  | "INVENTORY"
  | "SHORTAGE"
  | "EXPIRY"
  | "REQUESTS"
  | "DONATIONS"
  | "CAMPS"
  | "WORKFLOW"
  | "GENERAL";

export type AiInsightSeverity = "OK" | "INFO" | "WARN" | "CRITICAL";

export interface AiWorkflowShortcut {
  label: string;
  href: string;
  description?: string;
}

export interface AiInsight {
  id: string;
  category: AiQueryCategory;
  title: string;
  summary: string;
  severity: AiInsightSeverity;
  metricLabel: string;
  metricValue: string;
  recommendedAction: string;
  actionHref: string;
  actionLabel: string;
}

export type AiStructuredBlock =
  | {
      type: "metrics";
      title: string;
      items: Array<{
        label: string;
        value: string;
        tone?: AiInsightSeverity;
      }>;
    }
  | {
      type: "table";
      title: string;
      headers: string[];
      rows: string[][];
    }
  | {
      type: "workflow_links";
      title: string;
      links: AiWorkflowShortcut[];
    };

export interface AiMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  category: AiQueryCategory;
  timestamp: string;
  isError?: boolean;
  blocks?: AiStructuredBlock[];
  disclaimer?: string;
}

export interface AiChatSession {
  id: string;
  title: string;
  updatedAt: string;
  conversationId?: string;
  messages: AiMessage[];
}

export interface AiOperationalSnapshot {
  organizationName: string;
  inventory: BloodInventoryItem[];
  inventoryHistory: InventoryHistoryEntry[];
  requests: BloodRequest[];
  donors: Donor[];
  donations: DonationRecord[];
  camps: DonationCamp[];
  campaigns: Campaign[];
}

export interface AiSnapshotSummary {
  organizationName: string;
  totalUnitsAvailable: number;
  criticalOrOutGroups: BloodGroup[];
  lowGroups: BloodGroup[];
  expiryWatchGroups: BloodGroup[];
  openRequestsCount: number;
  urgentRequestsCount: number;
  eligibleDonorsCount: number;
  upcomingCampsCount: number;
  recentDonationsCount: number;
  generatedAt: string;
}

export interface AiInsightsResponse {
  insights: AiInsight[];
  summary: AiSnapshotSummary;
}

export interface BloodAvailabilityTrendPoint {
  bloodGroup: BloodGroup;
  currentUnits: number;
  netDelta: number;
  restockedUnits: number;
  dispatchedUnits: number;
  status: AvailabilityStatus;
  lastUpdatedAt: string | null;
  isStale: boolean;
}

export interface InventoryMovementSummary {
  totalRestocked: number;
  totalDispatched: number;
  netChange: number;
  totalEvents: number;
  staleGroupsCount: number;
}

export type ExpiryRiskLevel = "LOW" | "MODERATE" | "HIGH";

export interface ExpiryRiskItem {
  bloodGroup: BloodGroup;
  unitsAvailable: number;
  daysSinceUpdate: number;
  riskLevel: ExpiryRiskLevel;
  recommendation: string;
}

export interface DonationStatistics {
  totalDonations: number;
  totalUnits: number;
  byType: Record<DonationType, number>;
  repeatDonorRate: number;
  averageUnitsPerDonation: number;
}

export interface RequestFulfilmentAnalytics {
  totalRequests: number;
  openCount: number;
  fulfilledCount: number;
  partiallyFulfilledCount: number;
  fulfilmentRate: number;
  byUrgency: Record<
    RequestUrgency,
    { total: number; fulfilled: number; unitsRequired: number }
  >;
}

export interface CampAnalyticsItem {
  id: string;
  title: string;
  city: string;
  status: CampStatus;
  registeredCount: number;
  capacity: number;
  collectedUnits: number;
  targetUnits: number;
  utilizationRate: number;
  conversionRate: number;
}

export interface OrganizationPerformanceScore {
  overallScore: number;
  stockHealthScore: number;
  fulfilmentScore: number;
  dataFreshnessScore: number;
  communityScore: number;
  grade: "A" | "B" | "C" | "D";
}

export interface OrganizationAnalyticsReport {
  organizationName: string;
  generatedAt: string;
  availabilityTrends: BloodAvailabilityTrendPoint[];
  movementSummary: InventoryMovementSummary;
  expiryRisks: ExpiryRiskItem[];
  donationStats: DonationStatistics;
  fulfilmentAnalytics: RequestFulfilmentAnalytics;
  campAnalytics: CampAnalyticsItem[];
  performanceScore: OrganizationPerformanceScore;
  activeCampaignsCount: number;
  eligibleDonorsCount: number;
}

export type PartnerTier = "STRATEGIC" | "REGIONAL" | "COMMUNITY";
export type PartnershipStatus = "ACTIVE" | "MOU_PENDING" | "PAUSED";

export interface EcosystemPartner {
  id: string;
  organizationName: string;
  type: OrganizationType;
  city: string;
  state: string;
  isRuralOutreach: boolean;
  tier: PartnerTier;
  status: PartnershipStatus;
  sharedBloodGroups: BloodGroup[];
  contactEmail: string;
  contactPhone: string;
  lastSyncedAt: string;
  reliabilityScore: number;
}

export interface CreatePartnerInput {
  organizationName: string;
  type: OrganizationType;
  city: string;
  state: string;
  isRuralOutreach: boolean;
  tier: PartnerTier;
  sharedBloodGroups: BloodGroup[];
  contactEmail: string;
  contactPhone: string;
}

export type CollaborationDirection = "INCOMING" | "OUTGOING";
export type CollaborationStatus =
  | "OPEN"
  | "ACCEPTED"
  | "IN_TRANSIT"
  | "COMPLETED"
  | "DECLINED";

export interface InterOrgCollaboration {
  id: string;
  partnerId: string;
  partnerName: string;
  direction: CollaborationDirection;
  bloodGroup: BloodGroup;
  units: number;
  urgency: RequestUrgency;
  status: CollaborationStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCollaborationInput {
  partnerId: string;
  partnerName: string;
  direction: CollaborationDirection;
  bloodGroup: BloodGroup;
  units: number;
  urgency: RequestUrgency;
  notes?: string;
}

export type ExternalSourceType =
  | "GOVERNMENT_REGISTRY"
  | "HOSPITAL_LIMS"
  | "STATE_BLOOD_COUNCIL"
  | "NGO_FEED";

export type ExternalSourceStatus = "CONNECTED" | "DEGRADED" | "DISCONNECTED";

export interface ExternalDataSource {
  id: string;
  name: string;
  sourceType: ExternalSourceType;
  endpointLabel: string;
  status: ExternalSourceStatus;
  lastSyncAt: string;
  freshnessMinutes: number;
  recordsSynced: number;
  isEnabled: boolean;
}

export type RegionalCoverageTier =
  | "RURAL_UNDERSERVED"
  | "SEMI_URBAN"
  | "URBAN";

export interface RegionalOutreachZone {
  id: string;
  regionName: string;
  state: string;
  coverageTier: RegionalCoverageTier;
  activeCampsCount: number;
  partnerOrgsCount: number;
  populationReached: number;
  priorityLevel: "HIGH" | "MEDIUM" | "STANDARD";
}

export type VerificationCheckStatus = "VERIFIED" | "PENDING" | "EXPIRED";

export interface VerificationChecklistItem {
  id: string;
  label: string;
  category: "LICENSING" | "COLD_CHAIN" | "EMERGENCY_SLA" | "DATA_HYGIENE";
  status: VerificationCheckStatus;
  verifiedAt: string | null;
  notes: string | null;
}

export type RequestFlagReason =
  | "DUPLICATE_PATTERN"
  | "HIGH_UNIT_ANOMALY"
  | "UNVERIFIED_CONTACT"
  | "COMMUNITY_REPORTED";

export type RequestModerationStatus =
  | "PENDING_REVIEW"
  | "VERIFIED_SAFE"
  | "FLAGGED_BLOCKED";

export interface RequestIntegrityFlag {
  id: string;
  requestId: string;
  patientName: string;
  bloodGroup: BloodGroup;
  unitsRequired: number;
  city: string;
  reason: RequestFlagReason;
  riskScore: number;
  status: RequestModerationStatus;
  reviewerNotes: string | null;
  flaggedAt: string;
  updatedAt: string;
}

export type FeedbackAuthorType = "DONOR" | "PATIENT_FAMILY" | "PARTNER_ORG";
export type FeedbackStatus = "OPEN" | "ACKNOWLEDGED" | "RESOLVED";

export interface CommunityFeedback {
  id: string;
  authorName: string;
  authorType: FeedbackAuthorType;
  rating: number;
  category:
    | "AVAILABILITY_ACCURACY"
    | "RESPONSE_SPEED"
    | "CAMP_EXPERIENCE"
    | "STAFF_SUPPORT";
  comment: string;
  status: FeedbackStatus;
  orgReply: string | null;
  createdAt: string;
}

export interface UpdateFeedbackInput {
  status: FeedbackStatus;
  orgReply?: string;
}
