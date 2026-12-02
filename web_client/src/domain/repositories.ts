import type {
  AiInsightsResponse,
  AiMessage,
  AuthSession,
  AuthUser,
  BloodGroup,
  BloodInventoryItem,
  BloodRequest,
  BloodRequestResponse,
  BloodRequestStatus,
  CampRegistration,
  CampRegistrationStatus,
  CampStatus,
  Campaign,
  CampaignStatus,
  CreateCampInput,
  CreateCampRegistrationInput,
  CreateCampaignInput,
  CreateDonationRecordInput,
  CreateDonorInput,
  CreateStaffInput,
  DonationCamp,
  DonationRecord,
  Donor,
  DonorCoordination,
  DonorCoordinationStatus,
  InventoryHistoryEntry,
  OrganizationDashboard,
  OrganizationProfile,
  OrganizationRegistrationInput,
  PaginatedResponse,
  PermissionKey,
  RequestCoordinationNote,
  ResponseStatus,
  RolePermissionMatrix,
  StaffMember,
  StaffRole,
  UpdateCampInput,
  UpdateCampaignInput,
  UpdateOrganizationInput,
  UpdateStaffInput,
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

export interface RequestCoordinationRepository {
  listDonorCoordinations(requestId: string): Promise<DonorCoordination[]>;
  assignDonorToRequest(input: {
    requestId: string;
    donor: Donor;
    notes?: string;
  }): Promise<DonorCoordination>;
  updateDonorCoordinationStatus(
    id: string,
    status: DonorCoordinationStatus,
    notes?: string,
  ): Promise<DonorCoordination>;
  listCoordinationNotes(requestId: string): Promise<RequestCoordinationNote[]>;
  addCoordinationNote(
    requestId: string,
    authorName: string,
    message: string,
  ): Promise<RequestCoordinationNote>;
}

export interface DonationRecordRepository {
  listDonations(params?: {
    bloodGroup?: BloodGroup;
    q?: string;
  }): Promise<PaginatedResponse<DonationRecord>>;
  createDonation(input: CreateDonationRecordInput): Promise<DonationRecord>;
}

export interface CampRepository {
  listCamps(params?: {
    status?: CampStatus;
    q?: string;
  }): Promise<PaginatedResponse<DonationCamp>>;
  createCamp(input: CreateCampInput): Promise<DonationCamp>;
  updateCamp(id: string, patch: UpdateCampInput): Promise<DonationCamp>;
  listRegistrations(campId: string): Promise<CampRegistration[]>;
  registerForCamp(input: CreateCampRegistrationInput): Promise<CampRegistration>;
  updateRegistrationStatus(
    registrationId: string,
    status: CampRegistrationStatus,
    unitsDonated?: number,
  ): Promise<CampRegistration>;
}

export interface CampaignRepository {
  listCampaigns(params?: {
    status?: CampaignStatus;
  }): Promise<PaginatedResponse<Campaign>>;
  createCampaign(input: CreateCampaignInput): Promise<Campaign>;
  updateCampaign(id: string, patch: UpdateCampaignInput): Promise<Campaign>;
}

export interface StaffRepository {
  listStaff(): Promise<StaffMember[]>;
  inviteStaff(input: CreateStaffInput): Promise<StaffMember>;
  updateStaff(id: string, patch: UpdateStaffInput): Promise<StaffMember>;
  getRolePermissions(): Promise<RolePermissionMatrix>;
  updateRolePermissions(
    role: StaffRole,
    permissions: PermissionKey[],
  ): Promise<RolePermissionMatrix>;
}

export interface AiAssistantRepository {
  getOperationalInsights(): Promise<AiInsightsResponse>;
  askJyoti(query: string): Promise<AiMessage>;
  getConversationHistory(): Promise<AiMessage[]>;
  clearConversationHistory(): Promise<void>;
}
