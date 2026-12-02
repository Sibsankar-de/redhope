import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  BloodGroup,
  BloodRequestStatus,
  DonorResponseStatus,
  NotificationType,
  OrganizationStaffRole,
  RequestUrgency,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import type { OrganizationAccessService } from '../organizations/organization-access.service.js';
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

  it('distributes a request to verified orgs and suitable available donors', async () => {
    const notifyUser = vi.fn().mockResolvedValue({ id: 'notif-1' });
    const upsertDist = vi.fn().mockResolvedValue({});
    const upsertDonorResp = vi.fn().mockResolvedValue({});

    const prisma = {
      bloodRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-1',
          bloodGroup: BloodGroup.O_NEG,
          unitsRequired: 2,
          urgency: RequestUrgency.CRITICAL,
          city: 'Kolkata',
          state: 'WB',
          latitude: 22.5726,
          longitude: 88.3639,
          targetOrganizationId: null,
          status: BloodRequestStatus.OPEN,
        }),
      },
      organization: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'org-1',
            ownerId: 'owner-1',
            name: 'City Blood Bank',
            latitude: 22.58,
            longitude: 88.37,
          },
        ]),
      },
      bloodRequestDistribution: { upsert: upsertDist },
      donor: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'donor-1',
            userId: 'u-donor',
            city: 'Kolkata',
            latitude: 22.575,
            longitude: 88.365,
          },
        ]),
      },
      donorRequestResponse: { upsert: upsertDonorResp },
    } as unknown as PrismaService;

    const service = new RequestsCoordinationService(
      prisma,
      { notifyUser } as unknown as NotificationsService,
      orgAccess,
    );

    const result = await service.distributeRequest('req-1', {
      notifyDonors: true,
      radiusKm: 25,
    });

    expect(result.distributedOrgCount).toBe(1);
    expect(result.notifiedDonorCount).toBe(1);
    expect(upsertDist).toHaveBeenCalledTimes(1);
    expect(upsertDonorResp).toHaveBeenCalledTimes(1);
    expect(notifyUser).toHaveBeenCalledTimes(2);
  });

  it('records donor response and notifies the requester', async () => {
    const notifyUser = vi.fn().mockResolvedValue({ id: 'notif-1' });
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
      }),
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
