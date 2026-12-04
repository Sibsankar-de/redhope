import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DonorResponseStatus, UserRole } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { RequestRoutingService } from './request-routing.service.js';

const user = (id: string, role: UserRole) => ({ id, role, email: null, isActive: true });

function setup(routedCount: number) {
  const prisma = {
    bloodRequest: { findUnique: vi.fn().mockResolvedValue({ requesterId: 'u-req', targetOrganizationId: null }) },
    bloodRequestDistribution: { count: vi.fn().mockResolvedValue(routedCount) },
    donorRequestResponse: {
      findMany: vi.fn().mockResolvedValue([
        { id: 'r1', status: DonorResponseStatus.DECLINED, message: null, respondedAt: new Date(2), createdAt: new Date(), donor: { fullName: 'A', bloodGroup: 'O_POS', city: 'X', phone: '111' } },
        { id: 'r2', status: DonorResponseStatus.ACCEPTED, message: 'Coming', respondedAt: new Date(1), createdAt: new Date(), donor: { fullName: 'B', bloodGroup: 'O_POS', city: 'X', phone: '222' } },
        { id: 'r3', status: DonorResponseStatus.NOTIFIED, message: null, respondedAt: null, createdAt: new Date(), donor: { fullName: 'C', bloodGroup: 'O_NEG', city: 'X', phone: '333' } },
      ]),
    },
  };
  const orgAccess = { resolveForUser: vi.fn().mockResolvedValue({ organization: { id: 'org-1' } }) };
  return {
    service: new RequestRoutingService(prisma as unknown as PrismaService, orgAccess as unknown as OrganizationAccessService),
    prisma,
  };
}

describe('RequestRoutingService.listDonorResponses', () => {
  it('shows the requester responses, accepted first, sharing phones only for donors who said yes', async () => {
    const { service } = setup(0);
    const responses = await service.listDonorResponses(user('u-req', UserRole.USER), 'req-1');
    expect(responses.map((r) => [r.id, r.donor.phone])).toEqual([
      ['r2', '222'],
      ['r3', null],
      ['r1', null],
    ]);
  });

  it('lets staff of a routed organization see them, but not other organizations or users', async () => {
    await expect(setup(1).service.listDonorResponses(user('staff', UserRole.ORGANIZATION), 'req-1')).resolves.toHaveLength(3);
    await expect(setup(0).service.listDonorResponses(user('staff', UserRole.ORGANIZATION), 'req-1')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(setup(1).service.listDonorResponses(user('stranger', UserRole.USER), 'req-1')).rejects.toBeInstanceOf(ForbiddenException);
  });
});
