import { describe, expect, it, vi } from 'vitest';
import {
  AvailabilityStatus,
  BloodGroup,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { InventoryService } from './inventory.service.js';

describe('InventoryService', () => {
  it('updates inventory and records history delta in a transaction', async () => {
    const tx = {
      bloodInventory: {
        findUnique: vi.fn().mockResolvedValue({
          unitsAvailable: 5,
          status: AvailabilityStatus.LOW,
        }),
        upsert: vi.fn().mockResolvedValue({
          id: 'inv-1',
          bloodGroup: BloodGroup.O_POS,
          unitsAvailable: 14,
          status: AvailabilityStatus.AVAILABLE,
        }),
      },
      inventoryHistory: {
        create: vi.fn().mockResolvedValue({ id: 'hist-1' }),
      },
    };
    const prisma = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({ id: 'org-1' }),
      },
      $transaction: vi.fn(
        async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx),
      ),
    } as unknown as PrismaService;

    const service = new InventoryService(prisma);
    const updated = await service.updateBloodGroupInventory(
      'owner-1',
      BloodGroup.O_POS,
      { unitsAvailable: 14, reason: 'Camp replenishment' },
    );

    expect(updated.status).toBe(AvailabilityStatus.AVAILABLE);
    expect(tx.inventoryHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org-1',
        bloodGroup: BloodGroup.O_POS,
        previousUnits: 5,
        newUnits: 14,
        changeDelta: 9,
        previousStatus: AvailabilityStatus.LOW,
        newStatus: AvailabilityStatus.AVAILABLE,
      }),
    });
  });

  it('searches blood by location and filters out organizations outside radius', async () => {
    const prisma = {
      bloodInventory: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'inv-near',
            bloodGroup: BloodGroup.A_POS,
            unitsAvailable: 8,
            status: AvailabilityStatus.LOW,
            notes: null,
            updatedAt: new Date(),
            organization: {
              id: 'org-near',
              name: 'Near Bank',
              latitude: 22.58,
              longitude: 88.37,
            },
          },
          {
            id: 'inv-far',
            bloodGroup: BloodGroup.A_POS,
            unitsAvailable: 20,
            status: AvailabilityStatus.AVAILABLE,
            notes: null,
            updatedAt: new Date(),
            organization: {
              id: 'org-far',
              name: 'Far Bank',
              latitude: 28.6139,
              longitude: 77.209,
            },
          },
        ]),
      },
    } as unknown as PrismaService;

    const service = new InventoryService(prisma);
    const result = await service.searchBlood({
      bloodGroup: BloodGroup.A_POS,
      lat: 22.5726,
      lng: 88.3639,
      radiusKm: 25,
      minUnits: 1,
      includeOutOfStock: false,
      page: 1,
      limit: 20,
    });

    expect(result.total).toBe(1);
    expect(result.items[0]?.organization.id).toBe('org-near');
  });
});
