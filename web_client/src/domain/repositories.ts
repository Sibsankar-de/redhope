import type {
  ActivityItem,
  AdminUserRecord,
  BloodGroup,
  BloodInventoryItem,
  BloodRequest,
  CreateDonorInput,
  Donor,
  DonorStatus,
  InventoryHistoryEntry,
  OrganizationProfile,
  OrganizationRegistrationInput,
  RequestResponseDecision,
  VerificationStatus,
} from "./types";

export interface OrganizationRepository {
  getCurrentOrganization(): Promise<OrganizationProfile>;
  registerOrganization(
    input: OrganizationRegistrationInput,
  ): Promise<OrganizationProfile>;
  updateProfile(
    patch: Partial<OrganizationRegistrationInput>,
  ): Promise<OrganizationProfile>;
  submitVerification(notes: string): Promise<OrganizationProfile>;
}

export interface InventoryRepository {
  listInventory(): Promise<BloodInventoryItem[]>;
  updateStock(
    bloodGroup: BloodGroup,
    newUnits: number,
    minimumThreshold: number,
    reason: string,
  ): Promise<BloodInventoryItem[]>;
  listHistory(): Promise<InventoryHistoryEntry[]>;
}

export interface DonorRepository {
  listDonors(): Promise<Donor[]>;
  createDonor(input: CreateDonorInput): Promise<Donor>;
  updateDonorStatus(id: string, status: DonorStatus): Promise<Donor>;
}

export interface BloodRequestRepository {
  listRequests(): Promise<BloodRequest[]>;
  respondToRequest(
    requestId: string,
    decision: RequestResponseDecision,
    unitsCommitted: number,
    note: string,
  ): Promise<BloodRequest>;
  markFulfilled(requestId: string): Promise<BloodRequest>;
}

export interface AdminRepository {
  listOrganizations(): Promise<OrganizationProfile[]>;
  reviewOrganization(
    organizationId: string,
    status: VerificationStatus,
    notes: string,
  ): Promise<OrganizationProfile>;
  listUsers(): Promise<AdminUserRecord[]>;
  toggleUserActive(userId: string): Promise<AdminUserRecord>;
  listActivity(): Promise<ActivityItem[]>;
}
