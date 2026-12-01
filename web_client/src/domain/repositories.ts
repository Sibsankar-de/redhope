import type {
  AuthSession,
  AuthUser,
  BloodGroup,
  BloodInventoryItem,
  BloodRequest,
  BloodRequestResponse,
  BloodRequestStatus,
  CreateDonorInput,
  Donor,
  InventoryHistoryEntry,
  OrganizationDashboard,
  OrganizationProfile,
  OrganizationRegistrationInput,
  PaginatedResponse,
  ResponseStatus,
  UpdateOrganizationInput,
  VerificationStatus,
} from "./types";

export interface AuthRepository {
  login(email: string, password: string): Promise<AuthSession>;
  registerOrganization(
    input: OrganizationRegistrationInput,
  ): Promise<AuthSession & { organization: OrganizationProfile }>;
  getMe(): Promise<
    AuthUser & {
      organization: Pick<
        OrganizationProfile,
        "id" | "name" | "type" | "verificationStatus" | "city" | "state"
      > | null;
    }
  >;
}

export interface OrganizationRepository {
  getMyOrganization(): Promise<
    OrganizationProfile & { inventories: BloodInventoryItem[] }
  >;
  updateMyOrganization(
    patch: UpdateOrganizationInput,
  ): Promise<OrganizationProfile>;
  submitVerification(verificationNotes: string): Promise<OrganizationProfile>;
  getDashboard(): Promise<OrganizationDashboard>;
}

export interface InventoryRepository {
  getMyInventory(): Promise<{
    organization: Pick<
      OrganizationProfile,
      "id" | "name" | "verificationStatus"
    >;
    items: BloodInventoryItem[];
  }>;
  updateBloodGroup(
    bloodGroup: BloodGroup,
    unitsAvailable: number,
    reason?: string,
  ): Promise<BloodInventoryItem>;
  listHistory(bloodGroup?: BloodGroup): Promise<PaginatedResponse<InventoryHistoryEntry>>;
}

export interface DonorRepository {
  listDonors(params?: {
    bloodGroup?: BloodGroup;
    q?: string;
    scope?: "all" | "mine";
  }): Promise<PaginatedResponse<Donor>>;
  createDonor(input: CreateDonorInput): Promise<Donor>;
  updateDonorAvailability(id: string, isAvailable: boolean): Promise<Donor>;
}

export interface BloodRequestRepository {
  listRequests(params?: {
    status?: BloodRequestStatus;
  }): Promise<PaginatedResponse<BloodRequest>>;
  respondToRequest(
    requestId: string,
    status: ResponseStatus,
    unitsOffered: number,
    message?: string,
  ): Promise<BloodRequestResponse>;
}

export interface AdminRepository {
  listOrganizations(): Promise<PaginatedResponse<OrganizationProfile>>;
  verifyOrganization(
    organizationId: string,
    status: Exclude<VerificationStatus, "PENDING">,
    verificationNotes?: string,
  ): Promise<OrganizationProfile>;
  listUsers(): Promise<PaginatedResponse<AuthUser>>;
  updateUserStatus(userId: string, isActive: boolean): Promise<AuthUser>;
}
