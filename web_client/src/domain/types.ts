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
