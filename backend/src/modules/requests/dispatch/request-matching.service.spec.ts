import { describe, expect, it, vi } from 'vitest';
import { BloodGroup } from '../../../generated/prisma/client.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { RequestMatchingService } from './request-matching.service.js';

const request = {
  id: 'req-1',
  requesterId: 'u-req',
  bloodGroup: BloodGroup.A_POS,
  city: 'Kolkata',
  latitude: 22.5726,
  longitude: 88.3639,
  targetOrganizationId: 'org-target',
};

describe('RequestMatchingService', () => {
  it('finds compatible, available, rested donors other than the requester, exact group and nearest first', async () => {
    const findMany = vi.fn().mockResolvedValue([
      { id: 'far-exact', userId: 'u1', bloodGroup: BloodGroup.A_POS, latitude: 22.7, longitude: 88.36 },
      { id: 'near-o', userId: 'u2', bloodGroup: BloodGroup.O_NEG, latitude: 22.573, longitude: 88.364 },
      { id: 'near-exact', userId: 'u3', bloodGroup: BloodGroup.A_POS, latitude: 22.58, longitude: 88.37 },
      { id: 'no-coords', userId: 'u4', bloodGroup: BloodGroup.A_NEG, latitude: null, longitude: null },
      { id: 'too-far', userId: 'u5', bloodGroup: BloodGroup.A_POS, latitude: 24, longitude: 88.36 },
    ]);
    const service = new RequestMatchingService({ donor: { findMany } } as unknown as PrismaService);

    const donors = await service.findEligibleDonors(request, { radiusKm: 25 });

    expect(donors.map((d) => d.donorId)).toEqual(['near-exact', 'far-exact', 'near-o', 'no-coords']);
    const where = findMany.mock.calls[0]![0].where;
    expect(where.bloodGroup.in).toEqual([BloodGroup.A_POS, BloodGroup.O_NEG, BloodGroup.O_POS, BloodGroup.A_NEG]);
    expect(where).toMatchObject({ isAvailable: true, user: { isActive: true, id: { not: 'u-req' } } });
    const [cooldown, location] = where.AND;
    expect(cooldown.OR[1].lastDonationDate.lte.getTime()).toBeLessThanOrEqual(Date.now() - 89 * 24 * 3600 * 1000);
    expect(location.OR[1]).toEqual({ latitude: null, city: { equals: 'Kolkata', mode: 'insensitive' } });
  });

  it('always includes the verified target organization, even outside the radius', async () => {
    const findMany = vi.fn().mockResolvedValue([
      { id: 'org-target', name: 'T', latitude: 28.6, longitude: 77.2, inventories: [] },
      { id: 'org-far', name: 'F', latitude: 28.6, longitude: 77.2, inventories: [] },
      { id: 'org-near', name: 'N', latitude: 22.58, longitude: 88.37, inventories: [{ bloodGroup: BloodGroup.O_NEG, unitsAvailable: 2 }] },
    ]);
    const service = new RequestMatchingService({ organization: { findMany } } as unknown as PrismaService);

    const orgs = await service.findCandidateOrganizations(request, { radiusKm: 25 });

    expect(orgs.map((o) => o.id)).toEqual(['org-target', 'org-near']);
    expect(findMany.mock.calls[0]![0].where.OR).toContainEqual({ id: 'org-target' });
  });
});
