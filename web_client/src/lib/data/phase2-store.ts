import type {
  BloodGroup,
  CampRegistration,
  CampRegistrationStatus,
  CampStatus,
  Campaign,
  CampaignStatus,
  CreateCampInput,
  CreateCampRegistrationInput,
  CreateCampaignInput,
  CreateDonationRecordInput,
  CreateStaffInput,
  DonationCamp,
  DonationRecord,
  Donor,
  DonorCoordination,
  DonorCoordinationStatus,
  PaginatedResponse,
  PermissionKey,
  RequestCoordinationNote,
  RolePermissionMatrix,
  StaffMember,
  StaffRole,
  UpdateCampInput,
  UpdateCampaignInput,
  UpdateStaffInput,
} from "@/domain/types";

const KEYS = {
  coordinations: "redhope.phase2.coordinations",
  notes: "redhope.phase2.request_notes",
  donations: "redhope.phase2.donations",
  camps: "redhope.phase2.camps",
  registrations: "redhope.phase2.camp_registrations",
  campaigns: "redhope.phase2.campaigns",
  staff: "redhope.phase2.staff",
  rolePermissions: "redhope.phase2.role_permissions",
} as const;

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionMatrix = {
  ORG_ADMIN: [
    "manage_inventory",
    "manage_requests",
    "coordinate_donors",
    "manage_donations",
    "manage_camps",
    "manage_campaigns",
    "manage_staff",
    "view_reports",
    "manage_profile",
  ],
  COORDINATOR: [
    "manage_requests",
    "coordinate_donors",
    "manage_donations",
    "view_reports",
  ],
  INVENTORY_MANAGER: ["manage_inventory", "manage_donations", "view_reports"],
  CAMP_MANAGER: [
    "manage_camps",
    "manage_campaigns",
    "manage_donations",
    "view_reports",
  ],
  STAFF_VIEWER: ["view_reports"],
};

const SEED_CAMPS: DonationCamp[] = [
  {
    id: "camp-01",
    organizationId: "org-local",
    title: "Central Civic Center Blood Drive",
    description:
      "Community whole-blood donation drive with mobile screening and rapid donor check-in.",
    venue: "Civic Center Hall B",
    address: "14 MG Road, Sector 4",
    city: "Bengaluru",
    state: "Karnataka",
    startDate: "2026-12-12T09:00:00.000Z",
    endDate: "2026-12-12T16:00:00.000Z",
    targetUnits: 60,
    capacity: 80,
    status: "UPCOMING",
    registeredCount: 3,
    collectedUnits: 0,
    createdAt: "2026-11-28T10:00:00.000Z",
    updatedAt: "2026-11-28T10:00:00.000Z",
  },
  {
    id: "camp-02",
    organizationId: "org-local",
    title: "Tech Park Emergency Reserve Camp",
    description:
      "Focused drive for O- and O+ reserve replenishment ahead of holiday travel.",
    venue: "Orion Campus Atrium",
    address: "88 Outer Ring Road",
    city: "Bengaluru",
    state: "Karnataka",
    startDate: "2026-11-20T09:30:00.000Z",
    endDate: "2026-11-20T15:30:00.000Z",
    targetUnits: 45,
    capacity: 50,
    status: "COMPLETED",
    registeredCount: 2,
    collectedUnits: 2,
    createdAt: "2026-11-05T08:00:00.000Z",
    updatedAt: "2026-11-20T16:00:00.000Z",
  },
];

const SEED_REGISTRATIONS: CampRegistration[] = [
  {
    id: "reg-01",
    campId: "camp-01",
    donorId: null,
    donorName: "Ananya Rao",
    bloodGroup: "O_POS",
    phone: "+91 98450 11223",
    email: "ananya.rao@example.com",
    status: "REGISTERED",
    unitsDonated: 0,
    checkedInAt: null,
    notes: "Morning slot preferred",
    createdAt: "2026-11-29T09:15:00.000Z",
  },
  {
    id: "reg-02",
    campId: "camp-01",
    donorId: null,
    donorName: "Karthik Menon",
    bloodGroup: "A_POS",
    phone: "+91 98801 44556",
    email: null,
    status: "CHECKED_IN",
    unitsDonated: 0,
    checkedInAt: "2026-12-02T09:40:00.000Z",
    notes: null,
    createdAt: "2026-11-30T11:20:00.000Z",
  },
  {
    id: "reg-03",
    campId: "camp-01",
    donorId: null,
    donorName: "Meera Nair",
    bloodGroup: "O_NEG",
    phone: "+91 97412 77889",
    email: "meera.nair@example.com",
    status: "REGISTERED",
    unitsDonated: 0,
    checkedInAt: null,
    notes: "First-time camp participant",
    createdAt: "2026-12-01T14:10:00.000Z",
  },
  {
    id: "reg-04",
    campId: "camp-02",
    donorId: null,
    donorName: "Rohan Deshmukh",
    bloodGroup: "B_POS",
    phone: "+91 99002 33441",
    email: null,
    status: "DONATED",
    unitsDonated: 1,
    checkedInAt: "2026-11-20T10:15:00.000Z",
    notes: "Cleared screening",
    createdAt: "2026-11-18T12:00:00.000Z",
  },
  {
    id: "reg-05",
    campId: "camp-02",
    donorId: null,
    donorName: "Sneha Kulkarni",
    bloodGroup: "O_NEG",
    phone: "+91 98204 55667",
    email: null,
    status: "DONATED",
    unitsDonated: 1,
    checkedInAt: "2026-11-20T11:30:00.000Z",
    notes: null,
    createdAt: "2026-11-18T15:00:00.000Z",
  },
];

const SEED_CAMPAIGNS: Campaign[] = [
  {
    id: "cmp-01",
    organizationId: "org-local",
    title: "Winter O-Negative Reserve Drive",
    summary:
      "Targeted donor mobilization for O- and A- reserves across metro hospitals.",
    targetBloodGroups: ["O_NEG", "A_NEG", "B_NEG"],
    targetUnits: 120,
    achievedUnits: 48,
    city: "Bengaluru",
    state: "Karnataka",
    startDate: "2026-11-15",
    endDate: "2026-12-31",
    status: "ACTIVE",
    channels: ["SMS", "Mobile Push", "Community Camps"],
    createdAt: "2026-11-14T08:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "cmp-02",
    organizationId: "org-local",
    title: "University Youth Donor Awareness",
    summary:
      "Campus awareness and first-time donor registration campaign across 6 colleges.",
    targetBloodGroups: ["O_POS", "A_POS", "B_POS", "AB_POS"],
    targetUnits: 200,
    achievedUnits: 15,
    city: "Bengaluru",
    state: "Karnataka",
    startDate: "2026-12-10",
    endDate: "2027-01-20",
    status: "PLANNED",
    channels: ["Campus Booths", "Social Media", "Volunteers"],
    createdAt: "2026-11-25T11:00:00.000Z",
    updatedAt: "2026-11-25T11:00:00.000Z",
  },
];

const SEED_DONATIONS: DonationRecord[] = [
  {
    id: "don-rec-01",
    organizationId: "org-local",
    donorId: null,
    donorName: "Rohan Deshmukh",
    bloodGroup: "B_POS",
    donationType: "WHOLE_BLOOD",
    units: 1,
    donationDate: "2026-11-20",
    campId: "camp-02",
    campTitle: "Tech Park Emergency Reserve Camp",
    requestId: null,
    verifiedBy: "Dr. Kavita Iyer",
    notes: "Standard 450ml collection",
    createdAt: "2026-11-20T10:45:00.000Z",
  },
  {
    id: "don-rec-02",
    organizationId: "org-local",
    donorId: null,
    donorName: "Sneha Kulkarni",
    bloodGroup: "O_NEG",
    donationType: "WHOLE_BLOOD",
    units: 1,
    donationDate: "2026-11-20",
    campId: "camp-02",
    campTitle: "Tech Park Emergency Reserve Camp",
    requestId: null,
    verifiedBy: "Dr. Kavita Iyer",
    notes: "Universal donor reserve",
    createdAt: "2026-11-20T12:00:00.000Z",
  },
];

const SEED_STAFF: StaffMember[] = [
  {
    id: "stf-01",
    organizationId: "org-local",
    name: "Dr. Kavita Iyer",
    email: "kavita.iyer@redhope.org",
    phone: "+91 98451 10001",
    role: "ORG_ADMIN",
    isActive: true,
    lastActiveAt: "2026-12-02T14:20:00.000Z",
    createdAt: "2026-10-01T09:00:00.000Z",
  },
  {
    id: "stf-02",
    organizationId: "org-local",
    name: "Arjun Verma",
    email: "arjun.verma@redhope.org",
    phone: "+91 98451 10002",
    role: "COORDINATOR",
    isActive: true,
    lastActiveAt: "2026-12-02T13:10:00.000Z",
    createdAt: "2026-10-12T09:00:00.000Z",
  },
  {
    id: "stf-03",
    organizationId: "org-local",
    name: "Priya Nambiar",
    email: "priya.nambiar@redhope.org",
    phone: "+91 98451 10003",
    role: "CAMP_MANAGER",
    isActive: true,
    lastActiveAt: "2026-12-01T18:00:00.000Z",
    createdAt: "2026-11-01T09:00:00.000Z",
  },
];

function readStore<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStore<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors in restricted environments
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const localPhase2Store = {
  listDonorCoordinations(requestId: string): DonorCoordination[] {
    const all = readStore<DonorCoordination[]>(KEYS.coordinations, []);
    return all.filter((item) => item.requestId === requestId);
  },

  assignDonorToRequest(input: {
    requestId: string;
    donor: Donor;
    notes?: string;
  }): DonorCoordination {
    const all = readStore<DonorCoordination[]>(KEYS.coordinations, []);
    const existing = all.find(
      (item) =>
        item.requestId === input.requestId && item.donorId === input.donor.id,
    );
    if (existing) {
      return existing;
    }
    const now = new Date().toISOString();
    const created: DonorCoordination = {
      id: makeId("coord"),
      requestId: input.requestId,
      donorId: input.donor.id,
      donorName: input.donor.fullName,
      donorBloodGroup: input.donor.bloodGroup,
      donorPhone: input.donor.phone,
      donorCity: input.donor.city,
      status: "INVITED",
      notes: input.notes?.trim() || null,
      invitedAt: now,
      updatedAt: now,
    };
    writeStore(KEYS.coordinations, [created, ...all]);
    return created;
  },

  updateDonorCoordinationStatus(
    id: string,
    status: DonorCoordinationStatus,
    notes?: string,
  ): DonorCoordination {
    const all = readStore<DonorCoordination[]>(KEYS.coordinations, []);
    const now = new Date().toISOString();
    let updatedItem: DonorCoordination | null = null;
    const next = all.map((item) => {
      if (item.id !== id) return item;
      updatedItem = {
        ...item,
        status,
        notes: notes !== undefined ? notes.trim() || null : item.notes,
        updatedAt: now,
      };
      return updatedItem;
    });
    if (!updatedItem) {
      throw new Error("Donor coordination record not found.");
    }
    writeStore(KEYS.coordinations, next);
    return updatedItem;
  },

  listCoordinationNotes(requestId: string): RequestCoordinationNote[] {
    const all = readStore<RequestCoordinationNote[]>(KEYS.notes, []);
    return all.filter((n) => n.requestId === requestId);
  },

  addCoordinationNote(
    requestId: string,
    authorName: string,
    message: string,
  ): RequestCoordinationNote {
    const all = readStore<RequestCoordinationNote[]>(KEYS.notes, []);
    const created: RequestCoordinationNote = {
      id: makeId("note"),
      requestId,
      authorName: authorName.trim() || "Organization Coordinator",
      authorRole: "COORDINATOR",
      message: message.trim(),
      createdAt: new Date().toISOString(),
    };
    writeStore(KEYS.notes, [created, ...all]);
    return created;
  },

  listDonations(params?: {
    bloodGroup?: BloodGroup;
    q?: string;
  }): PaginatedResponse<DonationRecord> {
    const all = readStore<DonationRecord[]>(KEYS.donations, SEED_DONATIONS);
    const q = params?.q?.trim().toLowerCase();
    const filtered = all.filter((item) => {
      if (params?.bloodGroup && item.bloodGroup !== params.bloodGroup) {
        return false;
      }
      if (q) {
        const matches =
          item.donorName.toLowerCase().includes(q) ||
          (item.campTitle?.toLowerCase().includes(q) ?? false) ||
          item.verifiedBy.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
    return {
      items: filtered,
      total: filtered.length,
      page: 1,
      limit: 50,
    };
  },

  createDonation(input: CreateDonationRecordInput): DonationRecord {
    const all = readStore<DonationRecord[]>(KEYS.donations, SEED_DONATIONS);
    const created: DonationRecord = {
      id: makeId("don-rec"),
      organizationId: "org-local",
      donorId: input.donorId ?? null,
      donorName: input.donorName.trim(),
      bloodGroup: input.bloodGroup,
      donationType: input.donationType,
      units: Math.max(1, input.units),
      donationDate: input.donationDate,
      campId: input.campId ?? null,
      campTitle: input.campTitle ?? null,
      requestId: input.requestId ?? null,
      verifiedBy: input.verifiedBy.trim(),
      notes: input.notes?.trim() || null,
      createdAt: new Date().toISOString(),
    };
    writeStore(KEYS.donations, [created, ...all]);
    return created;
  },

  listCamps(params?: {
    status?: CampStatus;
    q?: string;
  }): PaginatedResponse<DonationCamp> {
    const all = readStore<DonationCamp[]>(KEYS.camps, SEED_CAMPS);
    const q = params?.q?.trim().toLowerCase();
    const filtered = all.filter((camp) => {
      if (params?.status && camp.status !== params.status) return false;
      if (q) {
        const matches =
          camp.title.toLowerCase().includes(q) ||
          camp.city.toLowerCase().includes(q) ||
          camp.venue.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
    return { items: filtered, total: filtered.length, page: 1, limit: 50 };
  },

  createCamp(input: CreateCampInput): DonationCamp {
    const all = readStore<DonationCamp[]>(KEYS.camps, SEED_CAMPS);
    const now = new Date().toISOString();
    const created: DonationCamp = {
      id: makeId("camp"),
      organizationId: "org-local",
      title: input.title.trim(),
      description: input.description?.trim() || null,
      venue: input.venue.trim(),
      address: input.address.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      startDate: input.startDate,
      endDate: input.endDate,
      targetUnits: Math.max(1, input.targetUnits),
      capacity: Math.max(1, input.capacity),
      status: input.status ?? "UPCOMING",
      registeredCount: 0,
      collectedUnits: 0,
      createdAt: now,
      updatedAt: now,
    };
    writeStore(KEYS.camps, [created, ...all]);
    return created;
  },

  updateCamp(id: string, patch: UpdateCampInput): DonationCamp {
    const all = readStore<DonationCamp[]>(KEYS.camps, SEED_CAMPS);
    const now = new Date().toISOString();
    let updated: DonationCamp | null = null;
    const next = all.map((camp) => {
      if (camp.id !== id) return camp;
      updated = {
        ...camp,
        ...patch,
        updatedAt: now,
      };
      return updated;
    });
    if (!updated) throw new Error("Donation camp not found.");
    writeStore(KEYS.camps, next);
    return updated;
  },

  listRegistrations(campId: string): CampRegistration[] {
    const all = readStore<CampRegistration[]>(
      KEYS.registrations,
      SEED_REGISTRATIONS,
    );
    return all.filter((r) => r.campId === campId);
  },

  registerForCamp(input: CreateCampRegistrationInput): CampRegistration {
    const all = readStore<CampRegistration[]>(
      KEYS.registrations,
      SEED_REGISTRATIONS,
    );
    const created: CampRegistration = {
      id: makeId("reg"),
      campId: input.campId,
      donorId: input.donorId ?? null,
      donorName: input.donorName.trim(),
      bloodGroup: input.bloodGroup,
      phone: input.phone.trim(),
      email: input.email?.trim() || null,
      status: "REGISTERED",
      unitsDonated: 0,
      checkedInAt: null,
      notes: input.notes?.trim() || null,
      createdAt: new Date().toISOString(),
    };
    const nextRegs = [created, ...all];
    writeStore(KEYS.registrations, nextRegs);

    const camps = readStore<DonationCamp[]>(KEYS.camps, SEED_CAMPS);
    const nextCamps = camps.map((c) =>
      c.id === input.campId
        ? {
            ...c,
            registeredCount: nextRegs.filter(
              (r) => r.campId === c.id && r.status !== "CANCELLED",
            ).length,
          }
        : c,
    );
    writeStore(KEYS.camps, nextCamps);
    return created;
  },

  updateRegistrationStatus(
    registrationId: string,
    status: CampRegistrationStatus,
    unitsDonated?: number,
  ): CampRegistration {
    const all = readStore<CampRegistration[]>(
      KEYS.registrations,
      SEED_REGISTRATIONS,
    );
    let updated: CampRegistration | null = null;
    const now = new Date().toISOString();
    const nextRegs = all.map((r) => {
      if (r.id !== registrationId) return r;
      const nextUnits =
        status === "DONATED" ? Math.max(1, unitsDonated ?? (r.unitsDonated || 1)) : 0;
      updated = {
        ...r,
        status,
        unitsDonated: nextUnits,
        checkedInAt:
          status === "CHECKED_IN" || status === "DONATED"
            ? r.checkedInAt ?? now
            : r.checkedInAt,
      };
      return updated;
    });
    if (!updated) throw new Error("Camp registration not found.");
    writeStore(KEYS.registrations, nextRegs);

    const targetCampId = (updated as CampRegistration).campId;
    const camps = readStore<DonationCamp[]>(KEYS.camps, SEED_CAMPS);
    const nextCamps = camps.map((c) => {
      if (c.id !== targetCampId) return c;
      const campRegs = nextRegs.filter((r) => r.campId === c.id);
      return {
        ...c,
        registeredCount: campRegs.filter((r) => r.status !== "CANCELLED").length,
        collectedUnits: campRegs.reduce((sum, r) => sum + r.unitsDonated, 0),
        updatedAt: now,
      };
    });
    writeStore(KEYS.camps, nextCamps);
    return updated;
  },

  listCampaigns(params?: {
    status?: CampaignStatus;
  }): PaginatedResponse<Campaign> {
    const all = readStore<Campaign[]>(KEYS.campaigns, SEED_CAMPAIGNS);
    const filtered = params?.status
      ? all.filter((c) => c.status === params.status)
      : all;
    return { items: filtered, total: filtered.length, page: 1, limit: 50 };
  },

  createCampaign(input: CreateCampaignInput): Campaign {
    const all = readStore<Campaign[]>(KEYS.campaigns, SEED_CAMPAIGNS);
    const now = new Date().toISOString();
    const created: Campaign = {
      id: makeId("cmp"),
      organizationId: "org-local",
      title: input.title.trim(),
      summary: input.summary.trim(),
      targetBloodGroups: input.targetBloodGroups,
      targetUnits: Math.max(1, input.targetUnits),
      achievedUnits: 0,
      city: input.city.trim(),
      state: input.state.trim(),
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.status ?? "PLANNED",
      channels: input.channels,
      createdAt: now,
      updatedAt: now,
    };
    writeStore(KEYS.campaigns, [created, ...all]);
    return created;
  },

  updateCampaign(id: string, patch: UpdateCampaignInput): Campaign {
    const all = readStore<Campaign[]>(KEYS.campaigns, SEED_CAMPAIGNS);
    const now = new Date().toISOString();
    let updated: Campaign | null = null;
    const next = all.map((c) => {
      if (c.id !== id) return c;
      updated = { ...c, ...patch, updatedAt: now };
      return updated;
    });
    if (!updated) throw new Error("Campaign not found.");
    writeStore(KEYS.campaigns, next);
    return updated;
  },

  listStaff(): StaffMember[] {
    return readStore<StaffMember[]>(KEYS.staff, SEED_STAFF);
  },

  inviteStaff(input: CreateStaffInput): StaffMember {
    const all = readStore<StaffMember[]>(KEYS.staff, SEED_STAFF);
    const created: StaffMember = {
      id: makeId("stf"),
      organizationId: "org-local",
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone?.trim() || null,
      role: input.role,
      isActive: true,
      lastActiveAt: null,
      createdAt: new Date().toISOString(),
    };
    writeStore(KEYS.staff, [created, ...all]);
    return created;
  },

  updateStaff(id: string, patch: UpdateStaffInput): StaffMember {
    const all = readStore<StaffMember[]>(KEYS.staff, SEED_STAFF);
    let updated: StaffMember | null = null;
    const next = all.map((member) => {
      if (member.id !== id) return member;
      updated = { ...member, ...patch };
      return updated;
    });
    if (!updated) throw new Error("Staff member not found.");
    writeStore(KEYS.staff, next);
    return updated;
  },

  getRolePermissions(): RolePermissionMatrix {
    return readStore<RolePermissionMatrix>(
      KEYS.rolePermissions,
      DEFAULT_ROLE_PERMISSIONS,
    );
  },

  updateRolePermissions(
    role: StaffRole,
    permissions: PermissionKey[],
  ): RolePermissionMatrix {
    const current = readStore<RolePermissionMatrix>(
      KEYS.rolePermissions,
      DEFAULT_ROLE_PERMISSIONS,
    );
    const next: RolePermissionMatrix = {
      ...current,
      [role]: permissions,
    };
    writeStore(KEYS.rolePermissions, next);
    return next;
  },
};
