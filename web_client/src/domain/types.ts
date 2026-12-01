export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export type OrganizationType = "blood_bank" | "hospital" | "ngo" | "clinic";

export type VerificationStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected";

export type AvailabilityStatus =
  | "available"
  | "low"
  | "critical"
  | "unavailable";

export interface OrganizationProfile {
  id: string;
  name: string;
  type: OrganizationType;
  licenseNumber: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  operatingHours: string;
  verificationStatus: VerificationStatus;
  verificationNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationRegistrationInput {
  name: string;
  type: OrganizationType;
  licenseNumber: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  operatingHours: string;
}

export interface BloodInventoryItem {
  bloodGroup: BloodGroup;
  unitsAvailable: number;
  minimumThreshold: number;
  status: AvailabilityStatus;
  lastUpdatedAt: string;
}

export interface InventoryHistoryEntry {
  id: string;
  bloodGroup: BloodGroup;
  previousUnits: number;
  newUnits: number;
  delta: number;
  reason: string;
  updatedBy: string;
  updatedAt: string;
}

export type DonorStatus = "active" | "deferred" | "inactive";

export interface Donor {
  id: string;
  fullName: string;
  bloodGroup: BloodGroup;
  phone: string;
  email: string;
  city: string;
  lastDonationDate: string | null;
  eligibleToDonate: boolean;
  status: DonorStatus;
}

export interface CreateDonorInput {
  fullName: string;
  bloodGroup: BloodGroup;
  phone: string;
  email: string;
  city: string;
  lastDonationDate: string | null;
  eligibleToDonate: boolean;
}

export type RequestUrgency = "critical" | "urgent" | "standard";
export type BloodRequestStatus =
  | "open"
  | "responded"
  | "fulfilled"
  | "declined";
export type RequestResponseDecision = "accepted" | "partial" | "declined";

export interface RequestResponse {
  decision: RequestResponseDecision;
  unitsCommitted: number;
  note: string;
  respondedAt: string;
}

export interface BloodRequest {
  id: string;
  patientName: string;
  bloodGroup: BloodGroup;
  unitsRequired: number;
  urgency: RequestUrgency;
  hospitalName: string;
  city: string;
  contactPhone: string;
  status: BloodRequestStatus;
  createdAt: string;
  organizationResponse: RequestResponse | null;
}

export type ActivityCategory =
  | "inventory"
  | "request"
  | "donor"
  | "verification";

export interface ActivityItem {
  id: string;
  category: ActivityCategory;
  summary: string;
  timestamp: string;
}

export type UserRole = "org_admin" | "staff" | "platform_admin";

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organizationName: string;
  active: boolean;
  createdAt: string;
}

export function computeAvailabilityStatus(
  units: number,
  minimumThreshold: number,
): AvailabilityStatus {
  if (units <= 0) return "unavailable";
  if (units <= Math.max(2, Math.floor(minimumThreshold / 2))) return "critical";
  if (units < minimumThreshold) return "low";
  return "available";
}
