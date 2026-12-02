import { BadRequestException, ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  CampRegistrationStatus,
  CampStatus,
  OrganizationStaffRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import type { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CampsService } from './camps.service.js';

describe('CampsService', () => {
  const orgAccess = {
    resolveForUser: vi.fn().mockResolvedValue({
      organization: {
        id: 'org-1',
        name: 'City Blood Bank',
        verificationStatus: VerificationStatus.VERIFIED,
        city: 'Kolkata',
        state: 'WB',
        ownerId: 'owner-1',
      },
      staffRole: OrganizationStaffRole.OWNER,
      permissions: ['MANAGE_CAMPS'],
    }),
  } as unknown as OrganizationAccessService;

  const notifications = {
    notifyUser: vi.fn().mockResolvedValue({ id: 'notif-1' }),
  } as unknown as NotificationsService;

  it('prevents duplicate active camp registration', async () => {
    const prisma = {
      donationCamp: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'camp-1',
          title: 'Mega Camp',
          status: CampStatus.UPCOMING,
          capacity: 50,
        }),
      },
      campRegistration: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'reg-1',
          status: CampRegistrationStatus.REGISTERED,
        }),
      },
    } as unknown as PrismaService;

    const service = new CampsService(prisma, orgAccess, notifications);
    await expect(
      service.registerForCamp('u1', 'camp-1', {}),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects registration when camp is at full capacity', async () => {
    const prisma = {
      donationCamp: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'camp-1',
          title: 'Mega Camp',
          status: CampStatus.UPCOMING,
          capacity: 10,
        }),
      },
      campRegistration: {
        findUnique: vi.fn().mockResolvedValue(null),
        count: vi.fn().mockResolvedValue(10),
      },
    } as unknown as PrismaService;

    const service = new CampsService(prisma, orgAccess, notifications);
    await expect(
      service.registerForCamp('u1', 'camp-1', {}),
    ).rejects.toThrow(BadRequestException);
  });
});
