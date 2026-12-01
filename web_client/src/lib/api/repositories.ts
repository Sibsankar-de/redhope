import type {
  AdminRepository,
  AuthRepository,
  BloodRequestRepository,
  DonorRepository,
  InventoryRepository,
  OrganizationRepository,
} from "@/domain/repositories";
import type {
  AuthSession,
  AuthUser,
  BloodGroup,
  BloodInventoryItem,
  BloodRequest,
  BloodRequestResponse,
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
} from "@/domain/types";
import { fetchJson } from "./client";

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
