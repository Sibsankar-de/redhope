import { describe, expect, it, vi } from 'vitest';
import type { JobQueue } from '../../../common/queue/job-queue.js';
import {
  BloodGroup,
  BloodRequestStatus,
  NotificationType,
  RequestUrgency,
} from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { NotificationsService } from '../../notifications/notifications.service.js';
import type { OrganizationAccessService } from '../../organizations/organization-access.service.js';
import { AUTOMATIC_DISPATCH, DISPATCH_BLOOD_REQUEST, RequestDispatchService } from './request-dispatch.service.js';
import type { RequestMatchingService } from './request-matching.service.js';

const baseRequest = {
  id: 'req-1',
  requesterId: 'u-req',
  bloodGroup: BloodGroup.O_POS,
  unitsRequired: 3,
  unitsFulfilled: 0,
  urgency: RequestUrgency.CRITICAL,
  city: 'Kolkata',
  state: 'WB',
  latitude: 22.57,
  longitude: 88.36,
  hospitalName: 'SSKM',
  targetOrganizationId: null as string | null,
  status: BloodRequestStatus.OPEN as BloodRequestStatus,
  dispatchedAt: null as Date | null,
};

function setup(options: {
  stock: Array<{ id: string; units: number }>;
  donors?: Array<{ donorId: string; userId: string }>;
  alreadyRouted?: string[];
  alreadyAlerted?: string[];
  request?: Partial<typeof baseRequest>;
}) {
  const prisma = {
    bloodRequest: {
      findUnique: vi.fn().mockResolvedValue({ ...baseRequest, ...options.request }),
      findMany: vi.fn().mockResolvedValue([]),
      update: vi.fn(),
    },
    bloodRequestDistribution: {
      findMany: vi.fn().mockResolvedValue((options.alreadyRouted ?? []).map((organizationId) => ({ organizationId }))),
      upsert: vi.fn(),
    },
    donorRequestResponse: {
      findMany: vi.fn().mockResolvedValue((options.alreadyAlerted ?? []).map((donorId) => ({ donorId }))),
      createMany: vi.fn(),
    },
    bloodRequestUpdate: { create: vi.fn() },
  };
  const matching = {
    findCandidateOrganizations: vi.fn().mockResolvedValue(
      options.stock.map((o) => ({
        id: o.id,
        name: o.id,
        distanceKm: 2,
        stock: o.units > 0 ? [{ bloodGroup: BloodGroup.O_NEG, unitsAvailable: o.units }] : [],
      })),
    ),
    findEligibleDonors: vi.fn().mockResolvedValue(
      (options.donors ?? []).map((d) => ({ ...d, bloodGroup: BloodGroup.O_POS, distanceKm: 3 })),
    ),
  };
  const notifyUser = vi.fn().mockResolvedValue({ id: 'n' });
  const orgAccess = {
    listMembersWithPermission: vi.fn(async (ids: string[]) => new Map(ids.map((id) => [id, [`${id}-owner`]]))),
  };
  const queue = { process: vi.fn(), enqueue: vi.fn() };
  const service = new RequestDispatchService(
    prisma as unknown as PrismaService,
    queue as unknown as JobQueue,
    matching as unknown as RequestMatchingService,
    { notifyUser } as unknown as NotificationsService,
    orgAccess as unknown as OrganizationAccessService,
  );
  return { service, prisma, matching, notifyUser, queue };
}

const notifiedUsers = (notifyUser: ReturnType<typeof vi.fn>, type: NotificationType) =>
  notifyUser.mock.calls.filter(([n]) => n.type === type).map(([n]) => n.userId);

describe('RequestDispatchService', () => {
  it('routes to stocked organizations and skips donors when stock covers the need', async () => {
    const { service, prisma, matching, notifyUser } = setup({ stock: [{ id: 'org-1', units: 4 }] });

    const result = await service.dispatch('req-1', AUTOMATIC_DISPATCH);

    expect(result).toMatchObject({ inventoryMatch: 'AVAILABLE', distributedOrgCount: 1, notifiedDonorCount: 0 });
    expect(prisma.bloodRequestDistribution.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: { requestId: 'req-1', organizationId: 'org-1', compatibleUnits: 4 } }),
    );
    expect(matching.findEligibleDonors).not.toHaveBeenCalled();
    expect(notifiedUsers(notifyUser, NotificationType.REQUEST_ROUTED)).toEqual(['org-1-owner']);
    expect(prisma.bloodRequest.update).toHaveBeenCalledWith({
      where: { id: 'req-1' },
      data: { inventoryMatch: 'AVAILABLE', dispatchedAt: expect.any(Date) },
    });
    expect(notifiedUsers(notifyUser, NotificationType.REQUEST_UPDATE)).toEqual(['u-req']);
  });

  it('alerts eligible donors when stock falls short and tells organizations', async () => {
    const { service, prisma, notifyUser } = setup({
      stock: [{ id: 'org-1', units: 1 }, { id: 'org-2', units: 0 }],
      donors: [{ donorId: 'd1', userId: 'u-d1' }, { donorId: 'd2', userId: 'u-d2' }],
    });

    const result = await service.dispatch('req-1', AUTOMATIC_DISPATCH);

    expect(result).toMatchObject({ inventoryMatch: 'PARTIAL', distributedOrgCount: 2, notifiedDonorCount: 2 });
    expect(prisma.donorRequestResponse.createMany).toHaveBeenCalledWith({
      data: [
        { requestId: 'req-1', donorId: 'd1', status: 'NOTIFIED' },
        { requestId: 'req-1', donorId: 'd2', status: 'NOTIFIED' },
      ],
      skipDuplicates: true,
    });
    expect(notifiedUsers(notifyUser, NotificationType.DONOR_REQUEST_ALERT)).toEqual(['u-d1', 'u-d2']);
    const orgMessage = notifyUser.mock.calls.find(([n]) => n.userId === 'org-2-owner')![0].message;
    expect(orgMessage).toContain('no compatible stock');
  });

  it('only alerts organizations and donors not reached by an earlier dispatch', async () => {
    const { service, notifyUser, prisma } = setup({
      stock: [{ id: 'org-1', units: 0 }],
      donors: [{ donorId: 'd1', userId: 'u-d1' }, { donorId: 'd2', userId: 'u-d2' }],
      alreadyRouted: ['org-1'],
      alreadyAlerted: ['d1'],
      request: { dispatchedAt: new Date() },
    });

    const result = await service.dispatch('req-1', AUTOMATIC_DISPATCH);

    expect(result).toMatchObject({ distributedOrgCount: 0, notifiedDonorCount: 1 });
    expect(notifiedUsers(notifyUser, NotificationType.REQUEST_ROUTED)).toEqual([]);
    expect(notifiedUsers(notifyUser, NotificationType.DONOR_REQUEST_ALERT)).toEqual(['u-d2']);
    expect(notifiedUsers(notifyUser, NotificationType.REQUEST_UPDATE)).toEqual([]);
    expect(prisma.bloodRequestUpdate.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ title: 'Request re-dispatched' }) }),
    );
  });

  it('ignores closed requests', async () => {
    const { service, matching } = setup({ stock: [], request: { status: BloodRequestStatus.CANCELLED } });
    await expect(service.dispatch('req-1', AUTOMATIC_DISPATCH)).resolves.toBeNull();
    expect(matching.findCandidateOrganizations).not.toHaveBeenCalled();
  });

  it('schedules through the queue and re-queues recent undispatched requests on startup', async () => {
    const { service, queue, prisma } = setup({ stock: [] });
    service.onModuleInit();
    expect(queue.process).toHaveBeenCalledWith(DISPATCH_BLOOD_REQUEST, expect.any(Function));

    prisma.bloodRequest.findMany.mockResolvedValue([{ id: 'req-9' }]);
    await service.onApplicationBootstrap();
    expect(queue.enqueue).toHaveBeenCalledWith(DISPATCH_BLOOD_REQUEST, { requestId: 'req-9' });
    expect(prisma.bloodRequest.findMany.mock.calls[0]![0].where).toMatchObject({ dispatchedAt: null });
  });
});
