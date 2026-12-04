import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  BloodGroup,
  BloodRequestStatus,
  DonorResponseStatus,
  NotificationType,
  OrganizationStaffRole,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import type { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type { RequestDispatchService } from './dispatch/request-dispatch.service.js';
import { RequestsCoordinationService } from './requests-coordination.service.js';

describe('RequestsCoordinationService', () => {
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
      permissions: ['MANAGE_REQUESTS'],
    }),
  } as unknown as OrganizationAccessService;

  it('delegates manual distribution to the dispatcher and rejects closed requests', async () => {
    const dispatch = vi
      .fn()
      .mockResolvedValueOnce({ requestId: 'req-1', distributedOrgCount: 1, notifiedDonorCount: 3 })
      .mockResolvedValueOnce(null);
    const service = new RequestsCoordinationService(
      {} as PrismaService,
      { notifyUser: vi.fn() } as unknown as NotificationsService,
      orgAccess,
      { dispatch } as unknown as RequestDispatchService,
    );

    await expect(
      service.distributeRequest('req-1', { notifyDonors: true, radiusKm: 30, organizationIds: ['org-9'] }),
    ).resolves.toMatchObject({ notifiedDonorCount: 3 });
    expect(dispatch).toHaveBeenCalledWith('req-1', {
      radiusKm: 30,
      organizationIds: ['org-9'],
      donorPolicy: 'ALWAYS',
    });
    await expect(
      service.distributeRequest('req-2', { notifyDonors: false, radiusKm: 25 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('records donor response and notifies the requester and routed organizations', async () => {
    const notifyUser = vi.fn().mockResolvedValue({ id: 'notif-1' });
    const notifyRoutedOrganizations = vi.fn();
    const prisma = {
      donor: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'donor-1',
          fullName: 'Rohan Das',
          bloodGroup: BloodGroup.O_NEG,
        }),
      },
      bloodRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-1',
          requesterId: 'u-req',
          status: BloodRequestStatus.OPEN,
        }),
      },
      donorRequestResponse: {
        upsert: vi.fn().mockResolvedValue({
          id: 'dr-1',
          status: DonorResponseStatus.ACCEPTED,
        }),
      },
    } as unknown as PrismaService;

    const service = new RequestsCoordinationService(
      prisma,
      { notifyUser } as unknown as NotificationsService,
      orgAccess,
      { notifyRoutedOrganizations } as unknown as RequestDispatchService,
    );

    const result = await service.donorRespondToRequest('u-donor', 'req-1', {
      status: DonorResponseStatus.ACCEPTED,
      message: 'On my way',
    });

    expect(result.status).toBe(DonorResponseStatus.ACCEPTED);
    expect(notifyUser).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u-req',
        type: NotificationType.DONOR_RESPONSE,
        title: 'Donor Rohan Das can donate',
      }),
    );
    expect(notifyRoutedOrganizations).toHaveBeenCalledWith(
      'req-1',
      expect.objectContaining({ type: NotificationType.DONOR_RESPONSE }),
    );
  });

  it('forbids unrelated users from viewing request messages', async () => {
    const prisma = {
      bloodRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-1',
          requesterId: 'other-user',
          status: BloodRequestStatus.OPEN,
        }),
      },
      donor: { findUnique: vi.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;

    const service = new RequestsCoordinationService(
      prisma,
      { notifyUser: vi.fn() } as unknown as NotificationsService,
      orgAccess,
      {} as RequestDispatchService,
    );

    await expect(
      service.listMessages(
        {
          id: 'stranger',
          email: 's@test.com',
          role: UserRole.USER,
          isActive: true,
        },
        'req-1',
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});
