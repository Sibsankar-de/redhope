import { buildOrganizationAnalyticsReport } from "@/domain/analytics";
import type {
  AdminRepository,
  AiAssistantRepository,
  AnalyticsRepository,
  AuthRepository,
  BloodRequestRepository,
  CampRepository,
  CampaignRepository,
  DonationRecordRepository,
  DonorRepository,
  EcosystemRepository,
  InventoryRepository,
  OrganizationRepository,
  RequestCoordinationRepository,
  StaffRepository,
  TrustRepository,
} from "@/domain/repositories";
import type {
  AiOperationalSnapshot,
  AuthSession,
  AuthUser,
  BloodGroup,
  BloodInventoryItem,
  BloodRequest,
  BloodRequestResponse,
  CampRegistration,
  Campaign,
  CreateDonorInput,
  DonationCamp,
  DonationRecord,
  Donor,
  DonorCoordination,
  InventoryHistoryEntry,
  OrganizationDashboard,
  OrganizationProfile,
  OrganizationRegistrationInput,
  PaginatedResponse,
  RequestCoordinationNote,
  ResponseStatus,
  RolePermissionMatrix,
  StaffMember,
  UpdateOrganizationInput,
  VerificationStatus,
} from "@/domain/types";
import { localPhase2Store } from "@/lib/data/phase2-store";
import { localPhase4Store } from "@/lib/data/phase4-store";
import {
  mapBackendAbuseReport,
  mapBackendAnalyticsToReport,
  mapBackendCollaboration,
  mapBackendExternalSource,
  mapBackendFeedback,
  mapBackendOutreachToZones,
  mapBackendPartnershipToPartner,
  type BackendAbuseReport,
  type BackendAnalyticsOverview,
  type BackendCollaboration,
  type BackendExpiringInventory,
  type BackendExternalSource,
  type BackendFeedbackItem,
  type BackendInventoryTrends,
  type BackendOutreachResponse,
  type BackendPartnership,
} from "./phase4-mapper";
import {
  mapBackendInsightsToResponse,
  mapBackendQueryToMessage,
  type BackendOrgInventoryInsightsResponse,
  type BackendOrgOperationalSummaryResponse,
  type BackendOrgQueryResponse,
} from "./ai-mapper";
import { ApiError, fetchJson, streamPostSse } from "./client";

function buildQuery(params: Record<string, string | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      qs.set(key, value);
    }
  }
  const encoded = qs.toString();
  return encoded ? `?${encoded}` : "";
}

export const authRepository: AuthRepository = {
  login(email, password) {
    return fetchJson<AuthSession>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  registerOrganization(input: OrganizationRegistrationInput) {
    return fetchJson<AuthSession & { organization: OrganizationProfile }>(
      "/api/v1/auth/register-organization",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
  },

  getMe() {
    return fetchJson<
      AuthUser & {
        organization: Pick<
          OrganizationProfile,
          "id" | "name" | "type" | "verificationStatus" | "city" | "state"
        > | null;
      }
    >("/api/v1/auth/me");
  },
};

export const organizationRepository: OrganizationRepository = {
  getMyOrganization() {
    return fetchJson<
      OrganizationProfile & { inventories: BloodInventoryItem[] }
    >("/api/v1/organizations/me");
  },

  updateMyOrganization(patch: UpdateOrganizationInput) {
    return fetchJson<OrganizationProfile>("/api/v1/organizations/me", {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  submitVerification(verificationNotes: string) {
    return fetchJson<OrganizationProfile>(
      "/api/v1/organizations/me/verification",
      {
        method: "POST",
        body: JSON.stringify({ verificationNotes }),
      },
    );
  },

  getDashboard() {
    return fetchJson<OrganizationDashboard>(
      "/api/v1/organizations/me/dashboard",
    );
  },
};

export const inventoryRepository: InventoryRepository = {
  getMyInventory() {
    return fetchJson<{
      organization: Pick<
        OrganizationProfile,
        "id" | "name" | "verificationStatus"
      >;
      items: BloodInventoryItem[];
    }>("/api/v1/organizations/me/inventory");
  },

  updateBloodGroup(
    bloodGroup: BloodGroup,
    unitsAvailable: number,
    reason?: string,
  ) {
    return fetchJson<BloodInventoryItem>(
      `/api/v1/organizations/me/inventory/${bloodGroup}`,
      {
        method: "PUT",
        body: JSON.stringify({
          unitsAvailable,
          ...(reason?.trim() ? { reason: reason.trim() } : {}),
        }),
      },
    );
  },

  listHistory(bloodGroup?: BloodGroup) {
    const query = buildQuery({ bloodGroup, limit: "50" });
    return fetchJson<PaginatedResponse<InventoryHistoryEntry>>(
      `/api/v1/organizations/me/inventory/history${query}`,
    );
  },
};

export const donorRepository: DonorRepository = {
  listDonors(params) {
    const query = buildQuery({
      bloodGroup: params?.bloodGroup,
      q: params?.q,
      scope: params?.scope ?? "all",
      limit: "50",
    });
    return fetchJson<PaginatedResponse<Donor>>(`/api/v1/donors${query}`);
  },

  createDonor(input: CreateDonorInput) {
    return fetchJson<Donor>("/api/v1/donors", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  updateDonorAvailability(id: string, isAvailable: boolean) {
    return fetchJson<Donor>(`/api/v1/donors/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ isAvailable }),
    });
  },
};

export const bloodRequestRepository: BloodRequestRepository = {
  listRequests(params) {
    const query = buildQuery({
      status: params?.status,
      limit: "50",
    });
    return fetchJson<PaginatedResponse<BloodRequest>>(
      `/api/v1/requests${query}`,
    );
  },

  respondToRequest(
    requestId: string,
    status: ResponseStatus,
    unitsOffered: number,
    message?: string,
  ) {
    return fetchJson<BloodRequestResponse>(
      `/api/v1/requests/${requestId}/respond`,
      {
        method: "POST",
        body: JSON.stringify({
          status,
          unitsOffered,
          ...(message?.trim() ? { message: message.trim() } : {}),
        }),
      },
    );
  },
};

export const adminRepository: AdminRepository = {
  listOrganizations() {
    return fetchJson<PaginatedResponse<OrganizationProfile>>(
      "/api/v1/admin/organizations?limit=50",
    );
  },

  verifyOrganization(
    organizationId: string,
    status: Exclude<VerificationStatus, "PENDING">,
    verificationNotes?: string,
  ) {
    return fetchJson<OrganizationProfile>(
      `/api/v1/admin/organizations/${organizationId}/verify`,
      {
        method: "PATCH",
        body: JSON.stringify({
          status,
          ...(verificationNotes?.trim()
            ? { verificationNotes: verificationNotes.trim() }
            : {}),
        }),
      },
    );
  },

  listUsers() {
    return fetchJson<PaginatedResponse<AuthUser>>(
      "/api/v1/admin/users?limit=50",
    );
  },

  updateUserStatus(userId: string, isActive: boolean) {
    return fetchJson<AuthUser>(`/api/v1/admin/users/${userId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  },
};

async function withLocalFallback<T>(
  remote: () => Promise<T>,
  fallback: () => T | Promise<T>,
): Promise<T> {
  try {
    return await remote();
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      throw err;
    }
    if (
      (err instanceof ApiError && (err.status === 404 || err.status === 501)) ||
      !(err instanceof ApiError)
    ) {
      return await fallback();
    }
    throw err;
  }
}

export const requestCoordinationRepository: RequestCoordinationRepository = {
  listDonorCoordinations(requestId) {
    return withLocalFallback(
      () =>
        fetchJson<DonorCoordination[]>(
          `/api/v1/requests/${requestId}/donor-coordinations`,
        ),
      () => localPhase2Store.listDonorCoordinations(requestId),
    );
  },

  assignDonorToRequest(input) {
    return withLocalFallback(
      () =>
        fetchJson<DonorCoordination>(
          `/api/v1/requests/${input.requestId}/donor-coordinations`,
          {
            method: "POST",
            body: JSON.stringify({
              donorId: input.donor.id,
              notes: input.notes,
            }),
          },
        ),
      () => localPhase2Store.assignDonorToRequest(input),
    );
  },

  updateDonorCoordinationStatus(id, status, notes) {
    return withLocalFallback(
      () =>
        fetchJson<DonorCoordination>(`/api/v1/donor-coordinations/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ status, notes }),
        }),
      () => localPhase2Store.updateDonorCoordinationStatus(id, status, notes),
    );
  },

  listCoordinationNotes(requestId) {
    return withLocalFallback(
      () =>
        fetchJson<RequestCoordinationNote[]>(
          `/api/v1/requests/${requestId}/notes`,
        ),
      () => localPhase2Store.listCoordinationNotes(requestId),
    );
  },

  addCoordinationNote(requestId, authorName, message) {
    return withLocalFallback(
      () =>
        fetchJson<RequestCoordinationNote>(
          `/api/v1/requests/${requestId}/notes`,
          {
            method: "POST",
            body: JSON.stringify({ authorName, message }),
          },
        ),
      () => localPhase2Store.addCoordinationNote(requestId, authorName, message),
    );
  },
};

export const donationRecordRepository: DonationRecordRepository = {
  listDonations(params) {
    const query = buildQuery({
      bloodGroup: params?.bloodGroup,
      q: params?.q,
      limit: "50",
    });
    return withLocalFallback(
      () =>
        fetchJson<PaginatedResponse<DonationRecord>>(
          `/api/v1/donations${query}`,
        ),
      () => localPhase2Store.listDonations(params),
    );
  },

  createDonation(input) {
    return withLocalFallback(
      () =>
        fetchJson<DonationRecord>("/api/v1/donations", {
          method: "POST",
          body: JSON.stringify(input),
        }),
      () => localPhase2Store.createDonation(input),
    );
  },
};

export const campRepository: CampRepository = {
  listCamps(params) {
    const query = buildQuery({
      status: params?.status,
      q: params?.q,
      limit: "50",
    });
    return withLocalFallback(
      () =>
        fetchJson<PaginatedResponse<DonationCamp>>(`/api/v1/camps${query}`),
      () => localPhase2Store.listCamps(params),
    );
  },

  createCamp(input) {
    return withLocalFallback(
      () =>
        fetchJson<DonationCamp>("/api/v1/camps", {
          method: "POST",
          body: JSON.stringify(input),
        }),
      () => localPhase2Store.createCamp(input),
    );
  },

  updateCamp(id, patch) {
    return withLocalFallback(
      () =>
        fetchJson<DonationCamp>(`/api/v1/camps/${id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        }),
      () => localPhase2Store.updateCamp(id, patch),
    );
  },

  listRegistrations(campId) {
    return withLocalFallback(
      () =>
        fetchJson<CampRegistration[]>(
          `/api/v1/camps/${campId}/registrations`,
        ),
      () => localPhase2Store.listRegistrations(campId),
    );
  },

  registerForCamp(input) {
    return withLocalFallback(
      () =>
        fetchJson<CampRegistration>(
          `/api/v1/camps/${input.campId}/registrations`,
          {
            method: "POST",
            body: JSON.stringify(input),
          },
        ),
      () => localPhase2Store.registerForCamp(input),
    );
  },

  updateRegistrationStatus(registrationId, status, unitsDonated) {
    return withLocalFallback(
      () =>
        fetchJson<CampRegistration>(
          `/api/v1/camp-registrations/${registrationId}`,
          {
            method: "PATCH",
            body: JSON.stringify({ status, unitsDonated }),
          },
        ),
      () =>
        localPhase2Store.updateRegistrationStatus(
          registrationId,
          status,
          unitsDonated,
        ),
    );
  },
};

export const campaignRepository: CampaignRepository = {
  listCampaigns(params) {
    const query = buildQuery({
      status: params?.status,
      limit: "50",
    });
    return withLocalFallback(
      () =>
        fetchJson<PaginatedResponse<Campaign>>(`/api/v1/campaigns${query}`),
      () => localPhase2Store.listCampaigns(params),
    );
  },

  createCampaign(input) {
    return withLocalFallback(
      () =>
        fetchJson<Campaign>("/api/v1/campaigns", {
          method: "POST",
          body: JSON.stringify(input),
        }),
      () => localPhase2Store.createCampaign(input),
    );
  },

  updateCampaign(id, patch) {
    return withLocalFallback(
      () =>
        fetchJson<Campaign>(`/api/v1/campaigns/${id}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        }),
      () => localPhase2Store.updateCampaign(id, patch),
    );
  },
};

interface BackendStaffRecord {
  id: string;
  organizationId: string;
  userId: string;
  role: "OWNER" | "ADMIN" | "COORDINATOR" | "INVENTORY_MANAGER" | "STAFF";
  isActive: boolean;
  createdAt: string;
  user: {
    id: string;
    email: string;
    name: string;
    phone?: string | null;
  };
}

function mapBackendStaffRole(
  role: BackendStaffRecord["role"],
): StaffMember["role"] {
  switch (role) {
    case "OWNER":
    case "ADMIN":
      return "ORG_ADMIN";
    case "COORDINATOR":
      return "COORDINATOR";
    case "INVENTORY_MANAGER":
      return "INVENTORY_MANAGER";
    case "STAFF":
    default:
      return "STAFF_VIEWER";
  }
}

function toBackendStaffRole(
  role: StaffMember["role"],
): "ADMIN" | "COORDINATOR" | "INVENTORY_MANAGER" | "STAFF" {
  switch (role) {
    case "ORG_ADMIN":
      return "ADMIN";
    case "COORDINATOR":
    case "CAMP_MANAGER":
      return "COORDINATOR";
    case "INVENTORY_MANAGER":
      return "INVENTORY_MANAGER";
    case "STAFF_VIEWER":
    default:
      return "STAFF";
  }
}

function mapBackendStaffToMember(item: BackendStaffRecord): StaffMember {
  return {
    id: item.id,
    organizationId: item.organizationId,
    name: item.user?.name ?? "Staff Member",
    email: item.user?.email ?? "",
    phone: item.user?.phone ?? null,
    role: mapBackendStaffRole(item.role),
    isActive: item.isActive,
    lastActiveAt: null,
    createdAt: item.createdAt,
  };
}

export const staffRepository: StaffRepository = {
  listStaff() {
    return withLocalFallback(
      async () => {
        const res = await fetchJson<
          BackendStaffRecord[] | { organizationId: string; items: BackendStaffRecord[] }
        >("/api/v1/organizations/me/staff");
        const list = Array.isArray(res) ? res : (res.items ?? []);
        return list.map(mapBackendStaffToMember);
      },
      () => localPhase2Store.listStaff(),
    );
  },

  inviteStaff(input) {
    return withLocalFallback(
      async () => {
        const created = await fetchJson<BackendStaffRecord>(
          "/api/v1/organizations/me/staff",
          {
            method: "POST",
            body: JSON.stringify({
              email: input.email,
              name: input.name,
              ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
              role: toBackendStaffRole(input.role),
            }),
          },
        );
        return mapBackendStaffToMember(created);
      },
      () => localPhase2Store.inviteStaff(input),
    );
  },

  updateStaff(id, patch) {
    return withLocalFallback(
      async () => {
        const updated = await fetchJson<BackendStaffRecord>(
          `/api/v1/organizations/me/staff/${id}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              ...(patch.role ? { role: toBackendStaffRole(patch.role) } : {}),
              ...(patch.isActive !== undefined
                ? { isActive: patch.isActive }
                : {}),
            }),
          },
        );
        return mapBackendStaffToMember(updated);
      },
      () => localPhase2Store.updateStaff(id, patch),
    );
  },

  getRolePermissions() {
    return withLocalFallback(
      () =>
        fetchJson<RolePermissionMatrix>(
          "/api/v1/organizations/me/role-permissions",
        ),
      () => localPhase2Store.getRolePermissions(),
    );
  },

  updateRolePermissions(role, permissions) {
    return withLocalFallback(
      () =>
        fetchJson<RolePermissionMatrix>(
          `/api/v1/organizations/me/role-permissions/${role}`,
          {
            method: "PUT",
            body: JSON.stringify({ permissions }),
          },
        ),
      () => localPhase2Store.updateRolePermissions(role, permissions),
    );
  },
};

async function loadOperationalSnapshot(): Promise<AiOperationalSnapshot> {
  const [invRes, historyRes, reqRes, donorsRes, donationsRes, campsRes, campaignsRes] =
    await Promise.all([
      inventoryRepository.getMyInventory(),
      inventoryRepository.listHistory(),
      bloodRequestRepository.listRequests(),
      donorRepository.listDonors(),
      donationRecordRepository.listDonations(),
      campRepository.listCamps(),
      campaignRepository.listCampaigns(),
    ]);

  return {
    organizationName: invRes.organization.name,
    inventory: invRes.items,
    inventoryHistory: historyRes.items,
    requests: reqRes.items,
    donors: donorsRes.items,
    donations: donationsRes.items,
    camps: campsRes.items,
    campaigns: campaignsRes.items,
  };
}

export const aiAssistantRepository: AiAssistantRepository = {
  async getOperationalInsights() {
    const [inv, ops] = await Promise.all([
      fetchJson<BackendOrgInventoryInsightsResponse>(
        "/api/v1/ai/organization/insights/inventory",
      ),
      fetchJson<BackendOrgOperationalSummaryResponse>(
        "/api/v1/ai/organization/insights/summary",
      ),
    ]);
    return mapBackendInsightsToResponse(inv, ops);
  },

  async askJyoti(query: string) {
    const res = await fetchJson<BackendOrgQueryResponse>(
      "/api/v1/ai/organization/query",
      {
        method: "POST",
        body: JSON.stringify({ query }),
      },
    );
    return mapBackendQueryToMessage(res);
  },

  async getConversationHistory() {
    return [];
  },

  async clearConversationHistory() {},

  async listChatSessions() {
    const res = await fetchJson<{
      items: Array<{
        id: string;
        title: string;
        updatedAt: string;
      }>;
    }>("/api/v1/ai/organization/conversations?page=1&limit=20");
    return res.items.map((item) => ({
      id: item.id,
      title: item.title,
      updatedAt: item.updatedAt,
      messages: [],
    }));
  },

  async getActiveChatSessionId() {
    return null;
  },

  async selectChatSession(sessionId: string) {
    const res = await fetchJson<{
      id: string;
      title: string;
      messages: Array<{
        id: string;
        role: "USER" | "ASSISTANT";
        content: string;
        intent: string | null;
        isError?: boolean;
        createdAt: string;
      }>;
    }>(`/api/v1/ai/organization/conversations/${encodeURIComponent(sessionId)}`);
    return res.messages.map((msg) => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      category: "GENERAL" as const,
      timestamp: msg.createdAt,
      isError: Boolean(msg.isError),
    }));
  },

  async startNewChatSession() {},

  async streamOrganizationChat(input, handlers) {
    await streamPostSse(
      "/api/v1/ai/organization/chat",
      {
        message: input.message,
        ...(input.conversationId ? { conversationId: input.conversationId } : {}),
        language: "en",
      },
      {
        onEvent(event, data) {
          const payload =
            typeof data === "object" && data !== null
              ? (data as Record<string, unknown>)
              : {};
          if (event === "room" && typeof payload.conversationId === "string") {
            handlers.onRoom?.({
              conversationId: payload.conversationId,
              title:
                typeof payload.title === "string" ? payload.title : "New Chat",
            });
          } else if (event === "delta" && typeof payload.text === "string") {
            handlers.onDelta?.(payload.text);
          } else if (event === "done" && typeof payload.conversationId === "string") {
            handlers.onDone?.({
              messageId:
                typeof payload.messageId === "string"
                  ? payload.messageId
                  : `msg-${Date.now()}`,
              conversationId: payload.conversationId,
              title:
                typeof payload.title === "string" ? payload.title : "New Chat",
              disclaimer:
                typeof payload.disclaimer === "string"
                  ? payload.disclaimer
                  : undefined,
            });
          } else if (event === "error") {
            handlers.onError?.({
              messageId:
                typeof payload.messageId === "string"
                  ? payload.messageId
                  : undefined,
              conversationId:
                typeof payload.conversationId === "string"
                  ? payload.conversationId
                  : undefined,
              title:
                typeof payload.title === "string" ? payload.title : undefined,
              message:
                typeof payload.message === "string"
                  ? payload.message
                  : "Something went wrong. Try again.",
            });
          }
        },
      },
    );
  },
};

export const analyticsRepository: AnalyticsRepository = {
  getOrganizationAnalytics() {
    return withLocalFallback(
      async () => {
        const [overview, trends, expiring] = await Promise.all([
          fetchJson<BackendAnalyticsOverview>(
            "/api/v1/analytics/organization/overview?days=30",
          ),
          fetchJson<BackendInventoryTrends>(
            "/api/v1/analytics/organization/inventory-trends?days=30",
          ),
          fetchJson<BackendExpiringInventory>(
            "/api/v1/analytics/organization/expiring-inventory?withinDays=7",
          ),
        ]);
        return mapBackendAnalyticsToReport(overview, trends, expiring);
      },
      async () => {
        const snapshot = await loadOperationalSnapshot();
        return buildOrganizationAnalyticsReport(snapshot);
      },
    );
  },
};

export const ecosystemRepository: EcosystemRepository = {
  listPartners() {
    return withLocalFallback(
      async () => {
        const items = await fetchJson<BackendPartnership[]>(
          "/api/v1/partnerships/me",
        );
        return items.length > 0
          ? items.map((p) => mapBackendPartnershipToPartner(p))
          : localPhase4Store.listPartners();
      },
      () => localPhase4Store.listPartners(),
    );
  },
  createPartner(input) {
    return Promise.resolve(localPhase4Store.createPartner(input));
  },
  updatePartnerStatus(id, status) {
    return withLocalFallback(
      async () => {
        const backendStatus =
          status === "ACTIVE"
            ? "ACTIVE"
            : status === "PAUSED"
              ? "ENDED"
              : "REJECTED";
        const updated = await fetchJson<BackendPartnership>(
          `/api/v1/partnerships/${id}/respond`,
          {
            method: "PATCH",
            body: JSON.stringify({ status: backendStatus }),
          },
        );
        return mapBackendPartnershipToPartner(updated);
      },
      () => localPhase4Store.updatePartnerStatus(id, status),
    );
  },
  listCollaborations() {
    return withLocalFallback(
      async () => {
        const items = await fetchJson<BackendCollaboration[]>(
          "/api/v1/partnerships/collaborations/me",
        );
        return items.length > 0
          ? items.map((c) => mapBackendCollaboration(c))
          : localPhase4Store.listCollaborations();
      },
      () => localPhase4Store.listCollaborations(),
    );
  },
  createCollaboration(input) {
    return withLocalFallback(
      async () => {
        const created = await fetchJson<BackendCollaboration>(
          "/api/v1/partnerships/collaborations",
          {
            method: "POST",
            body: JSON.stringify({
              receiverOrgId: input.partnerId,
              type:
                input.urgency === "CRITICAL"
                  ? "EMERGENCY_BACKUP"
                  : "BLOOD_UNIT_TRANSFER",
              bloodGroup: input.bloodGroup,
              unitsRequested: input.units,
              title: `${input.bloodGroup} (${input.units} units) Mutual Aid`,
              message: input.notes || "Inter-organization mutual aid request",
            }),
          },
        );
        return mapBackendCollaboration(created);
      },
      () => localPhase4Store.createCollaboration(input),
    );
  },
  updateCollaborationStatus(id, status) {
    return withLocalFallback(
      async () => {
        const backendStatus =
          status === "COMPLETED"
            ? "FULFILLED"
            : status === "DECLINED"
              ? "DECLINED"
              : "ACCEPTED";
        const updated = await fetchJson<BackendCollaboration>(
          `/api/v1/partnerships/collaborations/${id}/respond`,
          {
            method: "PATCH",
            body: JSON.stringify({ status: backendStatus }),
          },
        );
        return mapBackendCollaboration(updated);
      },
      () => localPhase4Store.updateCollaborationStatus(id, status),
    );
  },
  listExternalSources() {
    return withLocalFallback(
      async () => {
        const items = await fetchJson<BackendExternalSource[]>(
          "/api/v1/ecosystem/sources",
        );
        return items.length > 0
          ? items.map(mapBackendExternalSource)
          : localPhase4Store.listExternalSources();
      },
      () => localPhase4Store.listExternalSources(),
    );
  },
  syncExternalSource(id) {
    return withLocalFallback(
      async () => {
        const updated = await fetchJson<BackendExternalSource>(
          `/api/v1/ecosystem/sources/${id}/sync`,
          { method: "POST", body: JSON.stringify({ syncStatus: "SYNCED" }) },
        );
        return mapBackendExternalSource(updated);
      },
      () => localPhase4Store.syncExternalSource(id),
    );
  },
  toggleExternalSource(id, isEnabled) {
    return Promise.resolve(localPhase4Store.toggleExternalSource(id, isEnabled));
  },
  listRegionalZones() {
    return withLocalFallback(
      async () => {
        const res = await fetchJson<BackendOutreachResponse>(
          "/api/v1/community/outreach",
        );
        const zones = mapBackendOutreachToZones(res);
        return zones.length > 0 ? zones : localPhase4Store.listRegionalZones();
      },
      () => localPhase4Store.listRegionalZones(),
    );
  },
};

export const trustRepository: TrustRepository = {
  listVerificationChecklist() {
    return Promise.resolve(localPhase4Store.listVerificationChecklist());
  },
  updateVerificationCheck(id, status, notes) {
    return Promise.resolve(
      localPhase4Store.updateVerificationCheck(id, status, notes),
    );
  },
  listRequestFlags() {
    return withLocalFallback(
      async () => {
        const items = await fetchJson<BackendAbuseReport[]>(
          "/api/v1/trust/reports",
        );
        return items.length > 0
          ? items.map(mapBackendAbuseReport)
          : localPhase4Store.listRequestFlags();
      },
      () => localPhase4Store.listRequestFlags(),
    );
  },
  moderateRequestFlag(id, status, reviewerNotes) {
    return withLocalFallback(
      async () => {
        const updated = await fetchJson<BackendAbuseReport>(
          `/api/v1/trust/reports/${id}/resolve`,
          {
            method: "PATCH",
            body: JSON.stringify({
              status: status === "VERIFIED_SAFE" ? "DISMISSED" : "RESOLVED",
              flagTarget: status === "FLAGGED_BLOCKED",
              ...(reviewerNotes ? { resolutionNote: reviewerNotes } : {}),
            }),
          },
        );
        return mapBackendAbuseReport(updated);
      },
      () => localPhase4Store.moderateRequestFlag(id, status, reviewerNotes),
    );
  },
  listCommunityFeedback() {
    return withLocalFallback(
      async () => {
        const res = await fetchJson<
          { items?: BackendFeedbackItem[] } | BackendFeedbackItem[]
        >("/api/v1/trust/feedback");
        const items = Array.isArray(res) ? res : (res.items ?? []);
        return items.length > 0
          ? items.map(mapBackendFeedback)
          : localPhase4Store.listCommunityFeedback();
      },
      () => localPhase4Store.listCommunityFeedback(),
    );
  },
  updateFeedback(id, input) {
    return Promise.resolve(localPhase4Store.updateFeedback(id, input));
  },
};
