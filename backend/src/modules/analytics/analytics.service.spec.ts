import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  AvailabilityStatus,
  BloodGroup,
  CampRegistrationStatus,
  PartnershipStatus,
  ResponseStatus,
} from '../../generated/prisma/client.js';
import { AnalyticsService, classifyFreshness } from './analytics.service.js';

function createMocks() {
  const prisma = {
    bloodInventory: { findMany: vi.fn() },
    inventoryHistory: { findMany: vi.fn() },
    inventoryLot: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    bloodRequestDistribution: { count: vi.fn(), findMany: vi.fn() },
    bloodRequestResponse: { findMany: vi.fn() },
    donationRecord: { findMany: vi.fn() },
    donationCamp: { findMany: vi.fn(), count: vi.fn() },
    campaign: { count: vi.fn(), findMany: vi.fn() },
    volunteerParticipation: { count: vi.fn(), findMany: vi.fn() },
    organizationPartnership: { count: vi.fn() },
    organization: { count: vi.fn() },
    donor: { count: vi.fn() },
    bloodRequest: { count: vi.fn() },
    externalAvailabilitySource: { count: vi.fn() },
  };
  const orgAccess = {
    resolveForUser: vi.fn().mockResolvedValue({
      organization: {
        id: 'org-1',
        name: 'RedHope Central',
        verificationStatus: 'VERIFIED',
        city: 'Pune',
        state: 'MH',
        ownerId: 'user-1',
      },
      staffRole: 'OWNER',
      permissions: ['VIEW_REPORTS', 'MANAGE_INVENTORY'],
    }),
  };

  return {
    prisma,
    orgAccess,
    service: new AnalyticsService(prisma as never, orgAccess as never),
  };
}

describe('AnalyticsService', () => {
  it('classifies freshness levels accurately', () => {
    const now = new Date('2026-12-02T12:00:00Z');
    expect(classifyFreshness(null, now).level).toBe('UNKNOWN');
    expect(classifyFreshness(new Date('2026-12-02T06:00:00Z'), now).level).toBe(
      'FRESH',
    );
    expect(classifyFreshness(new Date('2026-11-30T18:00:00Z'), now).level).toBe(
      'AGING',
    );
    expect(classifyFreshness(new Date('2026-11-25T12:00:00Z'), now).level).toBe(
      'STALE',
    );
  });

  it('computes organization overview KPIs', async () => {
    const { prisma, service } = createMocks();
    const now = new Date();

    prisma.bloodInventory.findMany.mockResolvedValue([
      {
        bloodGroup: BloodGroup.O_POS,
        unitsAvailable: 18,
        status: AvailabilityStatus.AVAILABLE,
        updatedAt: now,
      },
      {
        bloodGroup: BloodGroup.AB_NEG,
        unitsAvailable: 0,
        status: AvailabilityStatus.OUT_OF_STOCK,
        updatedAt: now,
      },
    ]);
    prisma.bloodRequestDistribution.count.mockResolvedValue(4);
    prisma.bloodRequestResponse.findMany.mockResolvedValue([
      { status: ResponseStatus.FULFILLED, unitsOffered: 2 },
      { status: ResponseStatus.ACCEPTED, unitsOffered: 1 },
    ]);
    prisma.donationRecord.findMany.mockResolvedValue([
      { donorId: 'd-1', unitsDonated: 1, verifiedByOrg: true },
      { donorId: 'd-1', unitsDonated: 2, verifiedByOrg: true },
    ]);
    prisma.donationCamp.findMany.mockResolvedValue([
      {
        capacity: 50,
        registrations: [
          { status: CampRegistrationStatus.DONATED },
          { status: CampRegistrationStatus.REGISTERED },
        ],
      },
    ]);
    prisma.campaign.count.mockResolvedValue(2);
    prisma.volunteerParticipation.count.mockResolvedValue(5);
    prisma.organizationPartnership.count.mockResolvedValue(3);

    const overview = await service.getOrganizationOverview('user-1', {
      days: 30,
    });

    expect(overview.inventory.totalUnitsAvailable).toBe(18);
    expect(overview.inventory.criticalOrOutOfStockGroups).toBe(1);
    expect(overview.inventory.freshnessLevel).toBe('FRESH');
    expect(overview.requests.responseRatePct).toBe(50);
    expect(overview.requests.fulfilmentRatePct).toBe(50);
    expect(overview.donations.totalUnitsCollected).toBe(3);
    expect(overview.donations.uniqueDonors).toBe(1);
    expect(overview.camps.conversionRatePct).toBe(50);
    expect(overview.ecosystem.activePartnershipsCount).toBe(3);
  });

  it('aggregates inventory trends and blood group movements', async () => {
    const { prisma, service } = createMocks();
    prisma.bloodInventory.findMany.mockResolvedValue([
      {
        bloodGroup: BloodGroup.A_POS,
        unitsAvailable: 12,
        status: AvailabilityStatus.AVAILABLE,
      },
    ]);
    prisma.inventoryHistory.findMany.mockResolvedValue([
      {
        bloodGroup: BloodGroup.A_POS,
        changeDelta: 10,
        createdAt: new Date('2026-12-01T10:00:00Z'),
      },
      {
        bloodGroup: BloodGroup.A_POS,
        changeDelta: -3,
        createdAt: new Date('2026-12-01T15:00:00Z'),
      },
    ]);

    const result = await service.getInventoryTrends('user-1', { days: 7 });

    expect(result.dailyTrends).toEqual([
      {
        date: '2026-12-01',
        inflowUnits: 10,
        outflowUnits: 3,
        netDelta: 7,
        updatesCount: 2,
      },
    ]);
    expect(result.byBloodGroup[0]).toMatchObject({
      bloodGroup: BloodGroup.A_POS,
      currentUnits: 12,
      inflowUnits: 10,
      outflowUnits: 3,
      netDelta: 7,
    });
  });

  it('separates expired and expiring lots and flags aging stock', async () => {
    const { prisma, service } = createMocks();
    const past = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    const oldUpdate = new Date(Date.now() - 25 * 24 * 60 * 60 * 1000);

    prisma.inventoryLot.findMany.mockResolvedValue([
      { id: 'lot-1', bloodGroup: BloodGroup.O_NEG, units: 2, expiresAt: past },
      { id: 'lot-2', bloodGroup: BloodGroup.B_POS, units: 5, expiresAt: soon },
    ]);
    prisma.bloodInventory.findMany.mockResolvedValue([
      {
        bloodGroup: BloodGroup.A_NEG,
        unitsAvailable: 4,
        updatedAt: oldUpdate,
      },
    ]);

    const report = await service.getExpiringInventory('user-1', {
      withinDays: 14,
    });

    expect(report.totalExpiredUnits).toBe(2);
    expect(report.totalExpiringUnits).toBe(5);
    expect(report.agingStockAlerts).toHaveLength(1);
    expect(report.agingStockAlerts[0].bloodGroup).toBe(BloodGroup.A_NEG);
  });

  it('rejects inventory lot when expiresAt is not after collectedAt', async () => {
    const { service } = createMocks();
    const date = new Date('2026-12-01T10:00:00Z');
    await expect(
      service.createInventoryLot('user-1', {
        bloodGroup: BloodGroup.O_POS,
        units: 5,
        collectedAt: date,
        expiresAt: date,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns platform-wide ecosystem overview for admins', async () => {
    const { prisma, service } = createMocks();
    prisma.organization.count.mockResolvedValue(12);
    prisma.organizationPartnership.count.mockResolvedValue(6);
    prisma.donor.count.mockResolvedValue(45);
    prisma.bloodRequest.count.mockResolvedValue(30);
    prisma.donationCamp.count.mockResolvedValue(8);
    prisma.campaign.count.mockResolvedValue(4);
    prisma.externalAvailabilitySource.count.mockResolvedValue(2);

    const overview = await service.getEcosystemOverview();

    expect(overview).toEqual({
      verifiedOrganizations: 12,
      activePartnerships: 6,
      verifiedDonors: 45,
      fulfilledRequests: 30,
      ruralOutreach: { camps: 8, campaigns: 4 },
      activeExternalSources: 2,
    });
    expect(prisma.organizationPartnership.count).toHaveBeenCalledWith({
      where: { status: PartnershipStatus.ACTIVE },
    });
  });
});
