import {
  computeAvailabilityStatus,
  type ActivityItem,
  type AdminUserRecord,
  type BloodInventoryItem,
  type BloodRequest,
  type Donor,
  type InventoryHistoryEntry,
  type OrganizationProfile,
} from "@/domain/types";

export interface RedHopeStoreState {
  currentOrgId: string;
  organizations: OrganizationProfile[];
  inventory: BloodInventoryItem[];
  history: InventoryHistoryEntry[];
  donors: Donor[];
  requests: BloodRequest[];
  users: AdminUserRecord[];
  activity: ActivityItem[];
}

export function createInitialStoreState(): RedHopeStoreState {
  const organizations: OrganizationProfile[] = [
    {
      id: "org-1",
      name: "RedHope Central Blood Bank",
      type: "blood_bank",
      licenseNumber: "BB-MH-2024-0192",
      email: "operations@centralblood.redhope.org",
      phone: "+91 22 4012 8890",
      address: "14 Marine Lines, Medical District",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400020",
      operatingHours: "24/7 Emergency & Scheduled",
      verificationStatus: "approved",
      verificationNotes: "State blood council license verified.",
      createdAt: "2026-10-12T09:00:00.000Z",
      updatedAt: "2026-11-28T14:30:00.000Z",
    },
    {
      id: "org-2",
      name: "Sahyadri District Hospital Blood Unit",
      type: "hospital",
      licenseNumber: "HSP-MH-2025-0441",
      email: "bloodunit@sahyadri.org",
      phone: "+91 20 2567 1120",
      address: "88 Shivajinagar Road",
      city: "Pune",
      state: "Maharashtra",
      postalCode: "411005",
      operatingHours: "07:00 - 22:00 Daily",
      verificationStatus: "under_review",
      verificationNotes: "Awaiting final facility inspection certificate.",
      createdAt: "2026-11-20T11:15:00.000Z",
      updatedAt: "2026-11-29T10:00:00.000Z",
    },
    {
      id: "org-3",
      name: "Seva Rural Health NGO",
      type: "ngo",
      licenseNumber: "NGO-KA-2026-0087",
      email: "contact@sevarural.org",
      phone: "+91 80 2345 9910",
      address: "22 Gandhi Bazaar Main Rd",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "560004",
      operatingHours: "09:00 - 18:00 Mon-Sat",
      verificationStatus: "pending",
      verificationNotes: "Submitted registration application.",
      createdAt: "2026-11-30T08:45:00.000Z",
      updatedAt: "2026-11-30T08:45:00.000Z",
    },
  ];

  const rawStock: Array<{ group: BloodInventoryItem["bloodGroup"]; units: number; min: number }> = [
    { group: "A+", units: 24, min: 10 },
    { group: "A-", units: 4, min: 8 },
    { group: "B+", units: 19, min: 10 },
    { group: "B-", units: 2, min: 6 },
    { group: "AB+", units: 11, min: 6 },
    { group: "AB-", units: 0, min: 4 },
    { group: "O+", units: 32, min: 15 },
    { group: "O-", units: 3, min: 8 },
  ];

  const inventory: BloodInventoryItem[] = rawStock.map((item) => ({
    bloodGroup: item.group,
    unitsAvailable: item.units,
    minimumThreshold: item.min,
    status: computeAvailabilityStatus(item.units, item.min),
    lastUpdatedAt: "2026-12-01T08:15:00.000Z",
  }));

  const history: InventoryHistoryEntry[] = [
    {
      id: "hist-1",
      bloodGroup: "O-",
      previousUnits: 5,
      newUnits: 3,
      delta: -2,
      reason: "Issued to St. Jude Trauma Ward",
      updatedBy: "Dr. Meera Kulkarni",
      updatedAt: "2026-12-01T08:15:00.000Z",
    },
    {
      id: "hist-2",
      bloodGroup: "A+",
      previousUnits: 18,
      newUnits: 24,
      delta: 6,
      reason: "Morning donor intake batch #412",
      updatedBy: "Rohan Deshmukh",
      updatedAt: "2026-12-01T06:40:00.000Z",
    },
  ];

  const donors: Donor[] = [
    {
      id: "dnr-1",
      fullName: "Aarav Sharma",
      bloodGroup: "O+",
      phone: "+91 98201 44120",
      email: "aarav.sharma@example.com",
      city: "Mumbai",
      lastDonationDate: "2026-08-14",
      eligibleToDonate: true,
      status: "active",
    },
    {
      id: "dnr-2",
      fullName: "Priya Nair",
      bloodGroup: "O-",
      phone: "+91 98204 77310",
      email: "priya.nair@example.com",
      city: "Mumbai",
      lastDonationDate: "2026-10-02",
      eligibleToDonate: true,
      status: "active",
    },
    {
      id: "dnr-3",
      fullName: "Vikram Patel",
      bloodGroup: "B-",
      phone: "+91 98192 55301",
      email: "vikram.patel@example.com",
      city: "Thane",
      lastDonationDate: "2026-11-18",
      eligibleToDonate: false,
      status: "deferred",
    },
    {
      id: "dnr-4",
      fullName: "Sneha Joshi",
      bloodGroup: "A+",
      phone: "+91 97654 10293",
      email: "sneha.joshi@example.com",
      city: "Mumbai",
      lastDonationDate: "2026-07-05",
      eligibleToDonate: true,
      status: "active",
    },
  ];

  const requests: BloodRequest[] = [
    {
      id: "req-101",
      patientName: "Rajesh Verma",
      bloodGroup: "O-",
      unitsRequired: 2,
      urgency: "critical",
      hospitalName: "KEM General Hospital",
      city: "Mumbai",
      contactPhone: "+91 22 2410 7000",
      status: "open",
      createdAt: "2026-12-01T09:10:00.000Z",
      organizationResponse: null,
    },
    {
      id: "req-102",
      patientName: "Ananya Iyer",
      bloodGroup: "A+",
      unitsRequired: 3,
      urgency: "urgent",
      hospitalName: "Lilavati Medical Centre",
      city: "Mumbai",
      contactPhone: "+91 22 2675 1000",
      status: "responded",
      createdAt: "2026-12-01T07:30:00.000Z",
      organizationResponse: {
        decision: "accepted",
        unitsCommitted: 3,
        note: "Units reserved at dispatch desk B.",
        respondedAt: "2026-12-01T07:45:00.000Z",
      },
    },
    {
      id: "req-103",
      patientName: "Karan Malhotra",
      bloodGroup: "B-",
      unitsRequired: 2,
      urgency: "standard",
      hospitalName: "Nair Charitable Hospital",
      city: "Mumbai",
      contactPhone: "+91 22 2302 7643",
      status: "open",
      createdAt: "2026-11-30T19:20:00.000Z",
      organizationResponse: null,
    },
  ];

  const users: AdminUserRecord[] = [
    {
      id: "usr-1",
      name: "Dr. Meera Kulkarni",
      email: "meera@centralblood.redhope.org",
      role: "org_admin",
      organizationName: "RedHope Central Blood Bank",
      active: true,
      createdAt: "2026-10-12T09:05:00.000Z",
    },
    {
      id: "usr-2",
      name: "Rohan Deshmukh",
      email: "rohan@centralblood.redhope.org",
      role: "staff",
      organizationName: "RedHope Central Blood Bank",
      active: true,
      createdAt: "2026-10-15T10:00:00.000Z",
    },
    {
      id: "usr-3",
      name: "Anjali Rao",
      email: "anjali@sahyadri.org",
      role: "org_admin",
      organizationName: "Sahyadri District Hospital Blood Unit",
      active: true,
      createdAt: "2026-11-20T11:20:00.000Z",
    },
    {
      id: "usr-4",
      name: "Siddharth Menon",
      email: "platform.admin@redhope.org",
      role: "platform_admin",
      organizationName: "RedHope Platform Governance",
      active: true,
      createdAt: "2026-10-01T08:00:00.000Z",
    },
  ];

  const activity: ActivityItem[] = [
    {
      id: "act-1",
      category: "request",
      summary: "Critical request #req-101 received for 2 units of O-",
      timestamp: "2026-12-01T09:10:00.000Z",
    },
    {
      id: "act-2",
      category: "inventory",
      summary: "O- stock updated from 5 to 3 units",
      timestamp: "2026-12-01T08:15:00.000Z",
    },
    {
      id: "act-3",
      category: "request",
      summary: "Committed 3 units of A+ for request #req-102",
      timestamp: "2026-12-01T07:45:00.000Z",
    },
    {
      id: "act-4",
      category: "verification",
      summary: "Seva Rural Health NGO submitted verification documents",
      timestamp: "2026-11-30T08:45:00.000Z",
    },
  ];

  return {
    currentOrgId: "org-1",
    organizations,
    inventory,
    history,
    donors,
    requests,
    users,
    activity,
  };
}
