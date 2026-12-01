import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  AvailabilityStatus,
  BloodGroup,
  OrganizationType,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationsService } from './organizations.service.js';

describe('OrganizationsService', () => {
  it('computes dashboard inventory and activity summary', async () => {
    const prisma = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-1',
          name: 'City Blood Bank',
          type: OrganizationType.BLOOD_BANK,
          verificationStatus: VerificationStatus.VERIFIED,
          city: 'Kolkata',
          state: 'WB',
        }),
      },
      bloodInventory: {
        findMany: vi.fn().mockResolvedValue([
          {
            bloodGroup: BloodGroup.O_POS,
            unitsAvailable: 15,
            status: AvailabilityStatus.AVAILABLE,
          },
          {
            bloodGroup: BloodGroup.AB_NEG,
            unitsAvailable: 2,
            status: AvailabilityStatus.CRITICAL,
          },
          {
            bloodGroup: BloodGroup.A_NEG,
            unitsAvailable: 0,
            status: AvailabilityStatus.OUT_OF_STOCK,
          },
        ]),
      },
      bloodRequest: {
        count: vi.fn().mockResolvedValueOnce(5).mockResolvedValueOnce(2),
      },
      bloodRequestResponse: {
        count: vi.fn().mockResolvedValue(3),
      },
      donor: {
        count: vi.fn().mockResolvedValue(12),
      },
      inventoryHistory: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    } as unknown as PrismaService;

    const service = new OrganizationsService(prisma);
    const dashboard = await service.getMyDashboard('owner-1');

    expect(dashboard.inventorySummary.totalUnitsAvailable).toBe(17);
    expect(dashboard.inventorySummary.lowOrCriticalGroups).toEqual([
      BloodGroup.AB_NEG,
    ]);
    expect(dashboard.inventorySummary.outOfStockGroups).toEqual([
      BloodGroup.A_NEG,
    ]);
    expect(dashboard.requestsSummary.openRequestsInPlatform).toBe(5);
    expect(dashboard.requestsSummary.targetedOpenRequests).toBe(2);
    expect(dashboard.donorsSummary.managedDonorsCount).toBe(12);
  });

  it('filters and sorts verified organizations by distance', async () => {
    const prisma = {
      organization: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'far',
            name: 'Far Bank',
            latitude: 28.6139,
            longitude: 77.209,
          },
          {
            id: 'near',
            name: 'Near Bank',
            latitude: 22.58,
            longitude: 88.37,
          },
        ]),
      },
    } as unknown as PrismaService;

    const service = new OrganizationsService(prisma);
    const result = await service.discoverVerified({
      lat: 22.5726,
      lng: 88.3639,
      radiusKm: 20,
      page: 1,
      limit: 20,
    });

    expect(result.total).toBe(1);
    expect(result.items[0]?.id).toBe('near');
    expect(result.items[0]?.distanceKm).toBeLessThan(2);
  });

  it('throws NotFoundException for non-existent public organization', async () => {
    const prisma = {
      organization: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new OrganizationsService(prisma);
    await expect(
      service.getPublicOrganizationById('missing'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('resets rejected organization back to pending on verification submission', async () => {
    const update = vi.fn().mockResolvedValue({
      id: 'org-1',
      verificationStatus: VerificationStatus.PENDING,
      verificationNotes: 'Updated license doc',
    });
    const prisma = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-1',
          verificationStatus: VerificationStatus.REJECTED,
        }),
        update,
      },
    } as unknown as PrismaService;

    const service = new OrganizationsService(prisma);
    const result = await service.submitVerification('owner-1', {
      verificationNotes: 'Updated license doc',
    });

    expect(update).toHaveBeenCalledWith({
      where: { id: 'org-1' },
      data: {
        verificationNotes: 'Updated license doc',
        verificationStatus: VerificationStatus.PENDING,
      },
    });
    expect(result.verificationStatus).toBe(VerificationStatus.PENDING);
  });
});
