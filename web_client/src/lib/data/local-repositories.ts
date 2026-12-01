import type {
  AdminRepository,
  BloodRequestRepository,
  DonorRepository,
  InventoryRepository,
  OrganizationRepository,
} from "@/domain/repositories";
import {
  computeAvailabilityStatus,
  type ActivityCategory,
  type ActivityItem,
  type AdminUserRecord,
  type BloodGroup,
  type BloodRequest,
  type CreateDonorInput,
  type Donor,
  type DonorStatus,
  type InventoryHistoryEntry,
  type OrganizationProfile,
  type OrganizationRegistrationInput,
  type RequestResponseDecision,
  type VerificationStatus,
} from "@/domain/types";
import { createInitialStoreState, type RedHopeStoreState } from "./seed";

const STORAGE_KEY = "redhope.web_client.phase1.v1";

function readStore(): RedHopeStoreState {
  if (typeof window === "undefined") {
    return createInitialStoreState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialStoreState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as RedHopeStoreState;
  } catch {
    return createInitialStoreState();
  }
}

function writeStore(state: RedHopeStoreState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function prependActivity(
  state: RedHopeStoreState,
  category: ActivityCategory,
  summary: string,
): ActivityItem[] {
  const entry: ActivityItem = {
    id: `act-${Date.now()}`,
    category,
    summary,
    timestamp: new Date().toISOString(),
  };
  return [entry, ...state.activity].slice(0, 30);
}

export const organizationRepository: OrganizationRepository = {
  async getCurrentOrganization() {
    const state = readStore();
    return (
      state.organizations.find((o) => o.id === state.currentOrgId) ??
      state.organizations[0]
    );
  },

  async registerOrganization(input: OrganizationRegistrationInput) {
    const state = readStore();
    const now = new Date().toISOString();
    const created: OrganizationProfile = {
      id: `org-${Date.now()}`,
      ...input,
      verificationStatus: "pending",
      verificationNotes: "Application submitted via organization onboarding.",
      createdAt: now,
      updatedAt: now,
    };
    const next: RedHopeStoreState = {
      ...state,
      currentOrgId: created.id,
      organizations: [created, ...state.organizations],
      activity: prependActivity(
        state,
        "verification",
        `Registered organization: ${created.name}`,
      ),
    };
    writeStore(next);
    return created;
  },

  async updateProfile(patch: Partial<OrganizationRegistrationInput>) {
    const state = readStore();
    const now = new Date().toISOString();
    let updatedOrg: OrganizationProfile | null = null;
    const organizations = state.organizations.map((org) => {
      if (org.id !== state.currentOrgId) return org;
      updatedOrg = { ...org, ...patch, updatedAt: now };
      return updatedOrg;
    });
    if (!updatedOrg) {
      throw new Error("Current organization not found");
    }
    writeStore({
      ...state,
      organizations,
      activity: prependActivity(
        state,
        "verification",
        `Updated profile for ${(updatedOrg as OrganizationProfile).name}`,
      ),
    });
    return updatedOrg;
  },

  async submitVerification(notes: string) {
    const state = readStore();
    const now = new Date().toISOString();
    let updatedOrg: OrganizationProfile | null = null;
    const organizations = state.organizations.map((org) => {
      if (org.id !== state.currentOrgId) return org;
      updatedOrg = {
        ...org,
        verificationStatus: "under_review",
        verificationNotes: notes,
        updatedAt: now,
      };
      return updatedOrg;
    });
    if (!updatedOrg) {
      throw new Error("Current organization not found");
    }
    writeStore({
      ...state,
      organizations,
      activity: prependActivity(
        state,
        "verification",
        `Submitted verification review for ${(updatedOrg as OrganizationProfile).name}`,
      ),
    });
    return updatedOrg;
  },
};

export const inventoryRepository: InventoryRepository = {
  async listInventory() {
    return readStore().inventory;
  },

  async updateStock(
    bloodGroup: BloodGroup,
    newUnits: number,
    minimumThreshold: number,
    reason: string,
  ) {
    const state = readStore();
    const now = new Date().toISOString();
    const currentItem = state.inventory.find((i) => i.bloodGroup === bloodGroup);
    const previousUnits = currentItem?.unitsAvailable ?? 0;
    const safeUnits = Math.max(0, newUnits);
    const safeThreshold = Math.max(1, minimumThreshold);

    const inventory = state.inventory.map((item) =>
      item.bloodGroup === bloodGroup
        ? {
            ...item,
            unitsAvailable: safeUnits,
            minimumThreshold: safeThreshold,
            status: computeAvailabilityStatus(safeUnits, safeThreshold),
            lastUpdatedAt: now,
          }
        : item,
    );

    const historyEntry: InventoryHistoryEntry = {
      id: `hist-${Date.now()}`,
      bloodGroup,
      previousUnits,
      newUnits: safeUnits,
      delta: safeUnits - previousUnits,
      reason: reason.trim() || "Manual inventory adjustment",
      updatedBy: "Organization Operator",
      updatedAt: now,
    };

    writeStore({
      ...state,
      inventory,
      history: [historyEntry, ...state.history],
      activity: prependActivity(
        state,
        "inventory",
        `${bloodGroup} stock updated from ${previousUnits} to ${safeUnits} units`,
      ),
    });

    return inventory;
  },

  async listHistory() {
    return readStore().history;
  },
};

export const donorRepository: DonorRepository = {
  async listDonors() {
    return readStore().donors;
  },

  async createDonor(input: CreateDonorInput) {
    const state = readStore();
    const donor: Donor = {
      id: `dnr-${Date.now()}`,
      ...input,
      status: input.eligibleToDonate ? "active" : "deferred",
    };
    writeStore({
      ...state,
      donors: [donor, ...state.donors],
      activity: prependActivity(
        state,
        "donor",
        `Registered donor ${donor.fullName} (${donor.bloodGroup})`,
      ),
    });
    return donor;
  },

  async updateDonorStatus(id: string, status: DonorStatus) {
    const state = readStore();
    let updated: Donor | null = null;
    const donors = state.donors.map((d) => {
      if (d.id !== id) return d;
      updated = {
        ...d,
        status,
        eligibleToDonate: status === "active",
      };
      return updated;
    });
    if (!updated) {
      throw new Error("Donor not found");
    }
    writeStore({
      ...state,
      donors,
      activity: prependActivity(
        state,
        "donor",
        `Updated donor ${(updated as Donor).fullName} status to ${status}`,
      ),
    });
    return updated;
  },
};

export const bloodRequestRepository: BloodRequestRepository = {
  async listRequests() {
    return readStore().requests;
  },

  async respondToRequest(
    requestId: string,
    decision: RequestResponseDecision,
    unitsCommitted: number,
    note: string,
  ) {
    const state = readStore();
    const now = new Date().toISOString();
    let updated: BloodRequest | null = null;
    const requests = state.requests.map((req) => {
      if (req.id !== requestId) return req;
      updated = {
        ...req,
        status: decision === "declined" ? "declined" : "responded",
        organizationResponse: {
          decision,
          unitsCommitted: decision === "declined" ? 0 : Math.max(0, unitsCommitted),
          note: note.trim() || "Response recorded by organization.",
          respondedAt: now,
        },
      };
      return updated;
    });
    if (!updated) {
      throw new Error("Blood request not found");
    }
    const reqRef = updated as BloodRequest;
    writeStore({
      ...state,
      requests,
      activity: prependActivity(
        state,
        "request",
        `Responded (${decision}) to ${reqRef.bloodGroup} request #${reqRef.id}`,
      ),
    });
    return updated;
  },

  async markFulfilled(requestId: string) {
    const state = readStore();
    let updated: BloodRequest | null = null;
    const requests = state.requests.map((req) => {
      if (req.id !== requestId) return req;
      updated = { ...req, status: "fulfilled" };
      return updated;
    });
    if (!updated) {
      throw new Error("Blood request not found");
    }
    writeStore({
      ...state,
      requests,
      activity: prependActivity(
        state,
        "request",
        `Marked request #${requestId} as fulfilled`,
      ),
    });
    return updated;
  },
};

export const adminRepository: AdminRepository = {
  async listOrganizations() {
    return readStore().organizations;
  },

  async reviewOrganization(
    organizationId: string,
    status: VerificationStatus,
    notes: string,
  ) {
    const state = readStore();
    const now = new Date().toISOString();
    let updated: OrganizationProfile | null = null;
    const organizations = state.organizations.map((org) => {
      if (org.id !== organizationId) return org;
      updated = {
        ...org,
        verificationStatus: status,
        verificationNotes: notes.trim() || org.verificationNotes,
        updatedAt: now,
      };
      return updated;
    });
    if (!updated) {
      throw new Error("Organization not found");
    }
    const orgRef = updated as OrganizationProfile;
    writeStore({
      ...state,
      organizations,
      activity: prependActivity(
        state,
        "verification",
        `Admin set ${orgRef.name} verification to ${status}`,
      ),
    });
    return updated;
  },

  async listUsers() {
    return readStore().users;
  },

  async toggleUserActive(userId: string) {
    const state = readStore();
    let updated: AdminUserRecord | null = null;
    const users = state.users.map((u) => {
      if (u.id !== userId) return u;
      updated = { ...u, active: !u.active };
      return updated;
    });
    if (!updated) {
      throw new Error("User not found");
    }
    const userRef = updated as AdminUserRecord;
    writeStore({
      ...state,
      users,
      activity: prependActivity(
        state,
        "verification",
        `${userRef.active ? "Activated" : "Suspended"} user ${userRef.email}`,
      ),
    });
    return updated;
  },

  async listActivity() {
    return readStore().activity;
  },
};
