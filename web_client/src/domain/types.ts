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
  createdAt: string;
  updatedAt: string;
  responses: BloodRequestResponse[];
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
  blocks?: AiStructuredBlock[];
  disclaimer?: string;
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
