import type {
  CollaborationStatus,
  CommunityFeedback,
  CreateCollaborationInput,
  CreatePartnerInput,
  EcosystemPartner,
  ExternalDataSource,
  InterOrgCollaboration,
  PartnershipStatus,
  RegionalOutreachZone,
  RequestIntegrityFlag,
  RequestModerationStatus,
  UpdateFeedbackInput,
  VerificationCheckStatus,
  VerificationChecklistItem,
} from "@/domain/types";

interface Phase4State {
  partners: EcosystemPartner[];
  collaborations: InterOrgCollaboration[];
  externalSources: ExternalDataSource[];
  regionalZones: RegionalOutreachZone[];
  verificationChecklist: VerificationChecklistItem[];
  requestFlags: RequestIntegrityFlag[];
  communityFeedback: CommunityFeedback[];
}

const STORAGE_KEY = "redhope_phase4_store_v1";

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function minutesAgoIso(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function createInitialState(): Phase4State {
  return {
    partners: [
      {
        id: "prt_1",
        organizationName: "State Civil Hospital Blood Bank",
        type: "HOSPITAL",
        city: "Pune",
        state: "Maharashtra",
        isRuralOutreach: false,
        tier: "STRATEGIC",
        status: "ACTIVE",
        sharedBloodGroups: ["O_POS", "O_NEG", "A_POS", "B_POS"],
        contactEmail: "bloodbank@statecivilpune.org",
        contactPhone: "+91-20-2612-4401",
        lastSyncedAt: minutesAgoIso(18),
        reliabilityScore: 96,
      },
      {
        id: "prt_2",
        organizationName: "Sahyadri Rural Health NGO",
        type: "NGO",
        city: "Baramati",
        state: "Maharashtra",
        isRuralOutreach: true,
        tier: "REGIONAL",
        status: "ACTIVE",
        sharedBloodGroups: ["O_POS", "B_POS", "AB_POS"],
        contactEmail: "outreach@sahyadrirural.org",
        contactPhone: "+91-2112-224190",
        lastSyncedAt: minutesAgoIso(45),
        reliabilityScore: 92,
      },
      {
        id: "prt_3",
        organizationName: "Janata Seva Blood Centre",
        type: "BLOOD_BANK",
        city: "Satara",
        state: "Maharashtra",
        isRuralOutreach: true,
        tier: "COMMUNITY",
        status: "MOU_PENDING",
        sharedBloodGroups: ["A_NEG", "O_NEG"],
        contactEmail: "coord@janatasevablood.org",
        contactPhone: "+91-2162-238112",
        lastSyncedAt: daysAgoIso(2),
        reliabilityScore: 84,
      },
    ],
    collaborations: [
      {
        id: "col_1",
        partnerId: "prt_1",
        partnerName: "State Civil Hospital Blood Bank",
        direction: "INCOMING",
        bloodGroup: "O_NEG",
        units: 4,
        urgency: "CRITICAL",
        status: "OPEN",
        notes: "Trauma ward emergency — requesting 4 units O- transfer.",
        createdAt: minutesAgoIso(35),
        updatedAt: minutesAgoIso(35),
      },
      {
        id: "col_2",
        partnerId: "prt_2",
        partnerName: "Sahyadri Rural Health NGO",
        direction: "OUTGOING",
        bloodGroup: "B_POS",
        units: 6,
        urgency: "HIGH",
        status: "ACCEPTED",
        notes: "Mobile cold-chain dispatch scheduled for rural PHC camp.",
        createdAt: daysAgoIso(1),
        updatedAt: minutesAgoIso(90),
      },
    ],
    externalSources: [
      {
        id: "ext_1",
        name: "e-RaktKosh National Blood Registry",
        sourceType: "GOVERNMENT_REGISTRY",
        endpointLabel: "api.eraktkosh.gov.in/v2/availability",
        status: "CONNECTED",
        lastSyncAt: minutesAgoIso(12),
        freshnessMinutes: 12,
        recordsSynced: 148,
        isEnabled: true,
      },
      {
        id: "ext_2",
        name: "State Blood Transfusion Council (SBTC) Feed",
        sourceType: "STATE_BLOOD_COUNCIL",
        endpointLabel: "sbtc.maharashtra.gov.in/fhir/blood-stock",
        status: "CONNECTED",
        lastSyncAt: minutesAgoIso(28),
        freshnessMinutes: 28,
        recordsSynced: 64,
        isEnabled: true,
      },
      {
        id: "ext_3",
        name: "District Hospital LIMS Webhook",
        sourceType: "HOSPITAL_LIMS",
        endpointLabel: "lims.districthealth.local/webhooks/inventory",
        status: "DEGRADED",
        lastSyncAt: daysAgoIso(1),
        freshnessMinutes: 1440,
        recordsSynced: 19,
        isEnabled: true,
      },
    ],
    regionalZones: [
      {
        id: "reg_1",
        regionName: "Baramati & Indapur Rural Belt",
        state: "Maharashtra",
        coverageTier: "RURAL_UNDERSERVED",
        activeCampsCount: 3,
        partnerOrgsCount: 2,
        populationReached: 14500,
        priorityLevel: "HIGH",
      },
      {
        id: "reg_2",
        regionName: "Satara & Karad Corridor",
        state: "Maharashtra",
        coverageTier: "SEMI_URBAN",
        activeCampsCount: 2,
        partnerOrgsCount: 1,
        populationReached: 9200,
        priorityLevel: "MEDIUM",
      },
      {
        id: "reg_3",
        regionName: "Pune Metro Central",
        state: "Maharashtra",
        coverageTier: "URBAN",
        activeCampsCount: 4,
        partnerOrgsCount: 5,
        populationReached: 31000,
        priorityLevel: "STANDARD",
      },
    ],
    verificationChecklist: [
      {
        id: "chk_1",
        label: "State Drugs Control / Blood Centre License Validated",
        category: "LICENSING",
        status: "VERIFIED",
        verifiedAt: daysAgoIso(15),
        notes: "License renewal verified against SBTC registry.",
      },
      {
        id: "chk_2",
        label: "Cold-Chain Temperature Telemetry & Storage Audit",
        category: "COLD_CHAIN",
        status: "VERIFIED",
        verifiedAt: daysAgoIso(10),
        notes: "2-6°C primary storage logs compliant.",
      },
      {
        id: "chk_3",
        label: "24/7 Emergency Dispatch Contact & Escalation SLA",
        category: "EMERGENCY_SLA",
        status: "PENDING",
        verifiedAt: null,
        notes: "Awaiting secondary night-shift coordinator phone confirmation.",
      },
      {
        id: "chk_4",
        label: "Inventory Freshness SLA (< 48h update cadence)",
        category: "DATA_HYGIENE",
        status: "VERIFIED",
        verifiedAt: daysAgoIso(1),
        notes: "Automated sync active.",
      },
    ],
    requestFlags: [
      {
        id: "flg_1",
        requestId: "req_demo_104",
        patientName: "Ramesh Kulkarni",
        bloodGroup: "O_NEG",
        unitsRequired: 12,
        city: "Pune",
        reason: "HIGH_UNIT_ANOMALY",
        riskScore: 78,
        status: "PENDING_REVIEW",
        reviewerNotes: null,
        flaggedAt: minutesAgoIso(50),
        updatedAt: minutesAgoIso(50),
      },
      {
        id: "flg_2",
        requestId: "req_demo_098",
        patientName: "Anita Deshmukh",
        bloodGroup: "AB_NEG",
        unitsRequired: 2,
        city: "Satara",
        reason: "DUPLICATE_PATTERN",
        riskScore: 62,
        status: "VERIFIED_SAFE",
        reviewerNotes: "Confirmed with attending ICU resident.",
        flaggedAt: daysAgoIso(1),
        updatedAt: daysAgoIso(1),
      },
    ],
    communityFeedback: [
      {
        id: "fb_1",
        authorName: "Vikram Joshi",
        authorType: "DONOR",
        rating: 5,
        category: "CAMP_EXPERIENCE",
        comment:
          "Check-in at the mobile camp took under 5 minutes and post-donation refreshments were well organized.",
        status: "RESOLVED",
        orgReply: "Thank you Vikram! Your unit helped 3 patients this week.",
        createdAt: daysAgoIso(2),
      },
      {
        id: "fb_2",
        authorName: "Meera Patil",
        authorType: "PATIENT_FAMILY",
        rating: 4,
        category: "AVAILABILITY_ACCURACY",
        comment:
          "B+ units listed online matched stock at the counter, though phone response took 15 minutes during shift change.",
        status: "OPEN",
        orgReply: null,
        createdAt: minutesAgoIso(140),
      },
    ],
  };
}

let memoryState: Phase4State | null = null;

function readState(): Phase4State {
  if (typeof window === "undefined") {
    if (!memoryState) memoryState = createInitialState();
    return memoryState;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as Phase4State;
  } catch {
    return createInitialState();
  }
}

function writeState(next: Phase4State): void {
  if (typeof window === "undefined") {
    memoryState = next;
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
}

export const localPhase4Store = {
  listPartners(): EcosystemPartner[] {
    return readState().partners;
  },

  createPartner(input: CreatePartnerInput): EcosystemPartner {
    const state = readState();
    const partner: EcosystemPartner = {
      id: createId("prt"),
      organizationName: input.organizationName.trim(),
      type: input.type,
      city: input.city.trim(),
      state: input.state.trim(),
      isRuralOutreach: input.isRuralOutreach,
      tier: input.tier,
      status: "MOU_PENDING",
      sharedBloodGroups: input.sharedBloodGroups,
      contactEmail: input.contactEmail.trim(),
      contactPhone: input.contactPhone.trim(),
      lastSyncedAt: new Date().toISOString(),
      reliabilityScore: 90,
    };
    writeState({ ...state, partners: [partner, ...state.partners] });
    return partner;
  },

  updatePartnerStatus(
    id: string,
    status: PartnershipStatus,
  ): EcosystemPartner {
    const state = readState();
    let updated: EcosystemPartner | null = null;
    const partners = state.partners.map((p) => {
      if (p.id !== id) return p;
      updated = { ...p, status, lastSyncedAt: new Date().toISOString() };
      return updated;
    });
    if (!updated) throw new Error("Partner not found.");
    writeState({ ...state, partners });
    return updated;
  },

  listCollaborations(): InterOrgCollaboration[] {
    return readState().collaborations;
  },

  createCollaboration(input: CreateCollaborationInput): InterOrgCollaboration {
    const state = readState();
    const now = new Date().toISOString();
    const item: InterOrgCollaboration = {
      id: createId("col"),
      partnerId: input.partnerId,
      partnerName: input.partnerName,
      direction: input.direction,
      bloodGroup: input.bloodGroup,
      units: input.units,
      urgency: input.urgency,
      status: "OPEN",
      notes: input.notes?.trim() || null,
      createdAt: now,
      updatedAt: now,
    };
    writeState({
      ...state,
      collaborations: [item, ...state.collaborations],
    });
    return item;
  },

  updateCollaborationStatus(
    id: string,
    status: CollaborationStatus,
  ): InterOrgCollaboration {
    const state = readState();
    let updated: InterOrgCollaboration | null = null;
    const collaborations = state.collaborations.map((c) => {
      if (c.id !== id) return c;
      updated = { ...c, status, updatedAt: new Date().toISOString() };
      return updated;
    });
    if (!updated) throw new Error("Collaboration request not found.");
    writeState({ ...state, collaborations });
    return updated;
  },

  listExternalSources(): ExternalDataSource[] {
    return readState().externalSources;
  },

  syncExternalSource(id: string): ExternalDataSource {
    const state = readState();
    let updated: ExternalDataSource | null = null;
    const externalSources = state.externalSources.map((src) => {
      if (src.id !== id) return src;
      updated = {
        ...src,
        status: src.isEnabled ? "CONNECTED" : "DISCONNECTED",
        lastSyncAt: new Date().toISOString(),
        freshnessMinutes: 0,
        recordsSynced: src.recordsSynced + 3,
      };
      return updated;
    });
    if (!updated) throw new Error("External data source not found.");
    writeState({ ...state, externalSources });
    return updated;
  },

  toggleExternalSource(id: string, isEnabled: boolean): ExternalDataSource {
    const state = readState();
    let updated: ExternalDataSource | null = null;
    const externalSources = state.externalSources.map((src) => {
      if (src.id !== id) return src;
      updated = {
        ...src,
        isEnabled,
        status: isEnabled ? "CONNECTED" : "DISCONNECTED",
      };
      return updated;
    });
    if (!updated) throw new Error("External data source not found.");
    writeState({ ...state, externalSources });
    return updated;
  },

  listRegionalZones(): RegionalOutreachZone[] {
    return readState().regionalZones;
  },

  listVerificationChecklist(): VerificationChecklistItem[] {
    return readState().verificationChecklist;
  },

  updateVerificationCheck(
    id: string,
    status: VerificationCheckStatus,
    notes?: string,
  ): VerificationChecklistItem {
    const state = readState();
    let updated: VerificationChecklistItem | null = null;
    const verificationChecklist = state.verificationChecklist.map((item) => {
      if (item.id !== id) return item;
      updated = {
        ...item,
        status,
        verifiedAt: status === "VERIFIED" ? new Date().toISOString() : null,
        notes: notes !== undefined ? notes.trim() || null : item.notes,
      };
      return updated;
    });
    if (!updated) throw new Error("Verification check not found.");
    writeState({ ...state, verificationChecklist });
    return updated;
  },

  listRequestFlags(): RequestIntegrityFlag[] {
    return readState().requestFlags;
  },

  moderateRequestFlag(
    id: string,
    status: RequestModerationStatus,
    reviewerNotes?: string,
  ): RequestIntegrityFlag {
    const state = readState();
    let updated: RequestIntegrityFlag | null = null;
    const requestFlags = state.requestFlags.map((flag) => {
      if (flag.id !== id) return flag;
      updated = {
        ...flag,
        status,
        reviewerNotes:
          reviewerNotes !== undefined
            ? reviewerNotes.trim() || null
            : flag.reviewerNotes,
        updatedAt: new Date().toISOString(),
      };
      return updated;
    });
    if (!updated) throw new Error("Request flag not found.");
    writeState({ ...state, requestFlags });
    return updated;
  },

  listCommunityFeedback(): CommunityFeedback[] {
    return readState().communityFeedback;
  },

  updateFeedback(id: string, input: UpdateFeedbackInput): CommunityFeedback {
    const state = readState();
    let updated: CommunityFeedback | null = null;
    const communityFeedback = state.communityFeedback.map((fb) => {
      if (fb.id !== id) return fb;
      updated = {
        ...fb,
        status: input.status,
        orgReply:
          input.orgReply !== undefined
            ? input.orgReply.trim() || null
            : fb.orgReply,
      };
      return updated;
    });
    if (!updated) throw new Error("Feedback entry not found.");
    writeState({ ...state, communityFeedback });
    return updated;
  },
};
