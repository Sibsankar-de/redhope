import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  BloodGroup,
  BloodRequestStatus,
  DistributionStatus,
  NotificationType,
  RequestUrgency,
  ResponseStatus,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import type { RequestDispatchService } from './dispatch/request-dispatch.service.js';
import { RequestsService } from './requests.service.js';

describe('RequestsService', () => {
  it('creates an emergency blood request', async () => {
    const prisma = {
      bloodRequest: {
        create: vi.fn().mockResolvedValue({
          id: 'req-1',
          status: BloodRequestStatus.OPEN,
          bloodGroup: BloodGroup.O_NEG,
        }),
      },
    } as unknown as PrismaService;
    const notifications = {
      notifyUser: vi.fn(),
    } as unknown as NotificationsService;

    const schedule = vi.fn();
    const service = new RequestsService(prisma, notifications, { schedule } as unknown as RequestDispatchService);
    const created = await service.createRequest('u1', {
      patientName: 'Asha',
      bloodGroup: BloodGroup.O_NEG,
      unitsRequired: 2,
      urgency: RequestUrgency.CRITICAL,
      address: '10 Hospital Rd',
      city: 'Kolkata',
      state: 'WB',
      contactPhone: '9876543210',
    });

    expect(created.status).toBe(BloodRequestStatus.OPEN);
    expect(schedule).toHaveBeenCalledWith(created.id);
  });

  it('prevents unverified organizations from responding to requests', async () => {
    const prisma = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-1',
          name: 'Pending Org',
          verificationStatus: VerificationStatus.PENDING,
        }),
      },
    } as unknown as PrismaService;
    const notifications = {
      notifyUser: vi.fn(),
    } as unknown as NotificationsService;

    const service = new RequestsService(prisma, notifications, { schedule: vi.fn() } as unknown as RequestDispatchService);
    await expect(
      service.respondToRequest('owner-1', 'req-1', {
        status: ResponseStatus.ACCEPTED,
        unitsOffered: 2,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('records response, updates request status, and notifies requester', async () => {
    const tx = {
      bloodRequestResponse: {
        upsert: vi.fn().mockResolvedValue({
          id: 'resp-1',
          status: ResponseStatus.ACCEPTED,
          unitsOffered: 2,
        }),
      },
      bloodRequest: {
        update: vi.fn().mockResolvedValue({}),
      },
      bloodRequestDistribution: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };
    const prisma = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-1',
          name: 'Hope Blood Bank',
          verificationStatus: VerificationStatus.VERIFIED,
        }),
      },
      bloodRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-1',
          requesterId: 'u1',
          status: BloodRequestStatus.OPEN,
          bloodGroup: BloodGroup.O_NEG,
        }),
      },
      $transaction: vi.fn(
        async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx),
      ),
    } as unknown as PrismaService;
    const notifyUser = vi.fn().mockResolvedValue({});
    const notifications = {
      notifyUser,
    } as unknown as NotificationsService;

    const service = new RequestsService(prisma, notifications, { schedule: vi.fn() } as unknown as RequestDispatchService);
    const resp = await service.respondToRequest('owner-1', 'req-1', {
      status: ResponseStatus.ACCEPTED,
      unitsOffered: 2,
      message: 'Ready for pickup',
    });

    expect(resp.status).toBe(ResponseStatus.ACCEPTED);
    expect(tx.bloodRequest.update).toHaveBeenCalledWith({
      where: { id: 'req-1' },
      data: { status: BloodRequestStatus.ACCEPTED },
    });
    expect(tx.bloodRequestDistribution.updateMany).toHaveBeenCalledWith({
      where: { requestId: 'req-1', organizationId: 'org-1' },
      data: { status: DistributionStatus.ACCEPTED, respondedAt: expect.any(Date) },
    });
    expect(notifyUser).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u1',
        type: NotificationType.REQUEST_RESPONSE,
        referenceId: 'req-1',
      }),
    );
  });

  it('rejects cancelling an already fulfilled request', async () => {
    const prisma = {
      bloodRequest: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'req-1',
          requesterId: 'u1',
          status: BloodRequestStatus.FULFILLED,
        }),
      },
    } as unknown as PrismaService;
    const notifications = {
      notifyUser: vi.fn(),
    } as unknown as NotificationsService;

    const service = new RequestsService(prisma, notifications, { schedule: vi.fn() } as unknown as RequestDispatchService);
    await expect(
      service.cancelMyRequest('u1', 'req-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
