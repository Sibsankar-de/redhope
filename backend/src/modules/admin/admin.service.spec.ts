import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  NotificationType,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import { AdminService } from './admin.service.js';

describe('AdminService', () => {
  it('verifies an organization and sends a notification to the owner', async () => {
    const prisma = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-1',
          name: 'Hope Blood Bank',
          ownerId: 'owner-1',
        }),
        update: vi.fn().mockResolvedValue({
          id: 'org-1',
          verificationStatus: VerificationStatus.VERIFIED,
        }),
      },
    } as unknown as PrismaService;
    const notifyUser = vi.fn().mockResolvedValue({});
    const notifications = {
      notifyUser,
    } as unknown as NotificationsService;

    const service = new AdminService(prisma, notifications);
    const updated = await service.verifyOrganization('org-1', {
      status: VerificationStatus.VERIFIED,
      verificationNotes: 'License verified',
    });

    expect(updated.verificationStatus).toBe(VerificationStatus.VERIFIED);
    expect(notifyUser).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'owner-1',
        type: NotificationType.ORGANIZATION_VERIFICATION,
        referenceId: 'org-1',
      }),
    );
  });

  it('prevents an admin from deactivating their own account', async () => {
    const prisma = {} as PrismaService;
    const notifications = {} as NotificationsService;

    const service = new AdminService(prisma, notifications);
    await expect(
      service.updateUserStatus('admin-1', { isActive: false }, 'admin-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
