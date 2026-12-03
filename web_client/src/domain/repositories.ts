import type {
  AiInsightsResponse,
  AiChatSession,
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
  CollaborationStatus,
  CommunityFeedback,
  CreateCampInput,
  CreateCampRegistrationInput,
  CreateCampaignInput,
  CreateCollaborationInput,
  CreateDonationRecordInput,
  CreateDonorInput,
  CreatePartnerInput,
  CreateStaffInput,
  DonationCamp,
  DonationRecord,
  Donor,
  DonorCoordination,
  DonorCoordinationStatus,
  EcosystemPartner,
  ExternalDataSource,
  InterOrgCollaboration,
  InventoryHistoryEntry,
  OrganizationAnalyticsReport,
  OrganizationDashboard,
  OrganizationProfile,
  OrganizationRegistrationInput,
  PaginatedResponse,
  PartnershipStatus,
  PermissionKey,
  RegionalOutreachZone,
  RequestCoordinationNote,
  RequestIntegrityFlag,
  RequestModerationStatus,
  ResponseStatus,
  RolePermissionMatrix,
  StaffMember,
  StaffRole,
  UpdateCampInput,
  UpdateCampaignInput,
  UpdateFeedbackInput,
  UpdateOrganizationInput,
  UpdateStaffInput,
  VerificationCheckStatus,
  VerificationChecklistItem,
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

export interface StreamChatHandlers {
  onRoom?: (room: { conversationId: string; title: string }) => void;
  onDelta?: (text: string) => void;
  onDone?: (meta: {
    messageId: string;
    conversationId: string;
    title: string;
    disclaimer?: string;
  }) => void;
  onError?: (err: {
    messageId?: string;
    conversationId?: string;
    title?: string;
    message: string;
  }) => void;
}

export interface AiAssistantRepository {
  getOperationalInsights(): Promise<AiInsightsResponse>;
  askJyoti(query: string): Promise<AiMessage>;
  streamOrganizationChat(
    input: { message: string; conversationId?: string },
    handlers: StreamChatHandlers,
  ): Promise<void>;
  getConversationHistory(): Promise<AiMessage[]>;
  clearConversationHistory(): Promise<void>;
  listChatSessions(): Promise<AiChatSession[]>;
  getActiveChatSessionId(): Promise<string | null>;
  selectChatSession(sessionId: string): Promise<AiMessage[]>;
  startNewChatSession(): Promise<void>;
}

export interface AnalyticsRepository {
  getOrganizationAnalytics(): Promise<OrganizationAnalyticsReport>;
}

export interface EcosystemRepository {
  listPartners(): Promise<EcosystemPartner[]>;
  createPartner(input: CreatePartnerInput): Promise<EcosystemPartner>;
  updatePartnerStatus(
    id: string,
    status: PartnershipStatus,
  ): Promise<EcosystemPartner>;
  listCollaborations(): Promise<InterOrgCollaboration[]>;
  createCollaboration(
    input: CreateCollaborationInput,
  ): Promise<InterOrgCollaboration>;
  updateCollaborationStatus(
    id: string,
    status: CollaborationStatus,
  ): Promise<InterOrgCollaboration>;
  listExternalSources(): Promise<ExternalDataSource[]>;
  syncExternalSource(id: string): Promise<ExternalDataSource>;
  toggleExternalSource(id: string, isEnabled: boolean): Promise<ExternalDataSource>;
  listRegionalZones(): Promise<RegionalOutreachZone[]>;
}

export interface TrustRepository {
  listVerificationChecklist(): Promise<VerificationChecklistItem[]>;
  updateVerificationCheck(
    id: string,
    status: VerificationCheckStatus,
    notes?: string,
  ): Promise<VerificationChecklistItem>;
  listRequestFlags(): Promise<RequestIntegrityFlag[]>;
  moderateRequestFlag(
    id: string,
    status: RequestModerationStatus,
    reviewerNotes?: string,
  ): Promise<RequestIntegrityFlag>;
  listCommunityFeedback(): Promise<CommunityFeedback[]>;
  updateFeedback(
    id: string,
    input: UpdateFeedbackInput,
  ): Promise<CommunityFeedback>;
}
