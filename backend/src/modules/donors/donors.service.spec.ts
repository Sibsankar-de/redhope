import { ConflictException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { BloodGroup, UserRole } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { DonorsService } from './donors.service.js';

describe('DonorsService', () => {
  it('registers a user as a donor using user profile defaults', async () => {
    const prisma = {
      donor: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({
          id: 'donor-1',
          userId: 'u1',
          fullName: 'Ravi',
          bloodGroup: BloodGroup.B_POS,
        }),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({
          name: 'Ravi',
          phone: '9999999999',
          email: 'ravi@example.com',
          city: 'Kolkata',
          state: 'WB',
          address: null,
          latitude: null,
          longitude: null,
        }),
      },
    } as unknown as PrismaService;

    const service = new DonorsService(prisma);
    const created = await service.registerSelf('u1', {
      bloodGroup: BloodGroup.B_POS,
      isAvailable: true,
    });

    expect(created.id).toBe('donor-1');
  });

  it('rejects duplicate self donor registration', async () => {
    const prisma = {
      donor: {
        findUnique: vi.fn().mockResolvedValue({ id: 'donor-1' }),
      },
    } as unknown as PrismaService;

    const service = new DonorsService(prisma);
    await expect(
      service.registerSelf('u1', {
        bloodGroup: BloodGroup.B_POS,
        isAvailable: true,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('prevents an organization from editing a donor managed by another org', async () => {
    const prisma = {
      donor: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'donor-2',
          managedByOrgId: 'other-org',
        }),
      },
      organization: {
        findUnique: vi.fn().mockResolvedValue({ id: 'my-org' }),
      },
    } as unknown as PrismaService;

    const service = new DonorsService(prisma);
    await expect(
      service.updateManagedDonor(
        {
          id: 'owner-1',
          email: 'o@org.com',
          role: UserRole.ORGANIZATION,
          isActive: true,
        },
        'donor-2',
        { isAvailable: false },
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
