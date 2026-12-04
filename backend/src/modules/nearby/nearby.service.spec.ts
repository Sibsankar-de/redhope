import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { BloodGroup, VerificationStatus } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { resolveNearbyOrigin } from './nearby-origin.js';
import { NearbyService, rankByDistance } from './nearby.service.js';

const kolkata = { latitude: 22.5726, longitude: 88.3639 };

describe('resolveNearbyOrigin', () => {
  it('prefers the first candidate with a usable location', () => {
    expect(resolveNearbyOrigin({ city: ' Pune ' }, kolkata)).toEqual({ kind: 'city', city: 'Pune' });
    expect(resolveNearbyOrigin({}, { ...kolkata, city: 'Kolkata' })).toEqual({ kind: 'point', point: kolkata });
  });

  it('ignores half coordinates and fails without any location', () => {
    expect(resolveNearbyOrigin({ latitude: 1, city: 'Delhi' })).toEqual({ kind: 'city', city: 'Delhi' });
    expect(() => resolveNearbyOrigin({}, { city: '  ' })).toThrow(BadRequestException);
  });
});

describe('rankByDistance', () => {
  const rows = [
    { id: 'far', point: { latitude: 23.5, longitude: 88.36 } },
    { id: 'near', point: { latitude: 22.58, longitude: 88.37 } },
    { id: 'mid', point: { latitude: 22.7, longitude: 88.36 } },
    { id: 'none', point: null },
  ];

  it('keeps only rows within the radius, nearest first', () => {
    const ranked = rankByDistance(rows, { kind: 'point', point: kolkata }, { radiusKm: 25, limit: 10 }, (r) => r.point);
    expect(ranked.map((r) => r.row.id)).toEqual(['near', 'mid']);
    expect(ranked[0]!.distanceKm).toBeLessThan(2);
  });

  it('keeps database order for city searches', () => {
    const ranked = rankByDistance(rows, { kind: 'city', city: 'Kolkata' }, { radiusKm: 25, limit: 2 }, (r) => r.point);
    expect(ranked.map((r) => [r.row.id, r.distanceKm])).toEqual([['far', null], ['near', null]]);
  });
});

describe('NearbyService.findBloodBanks', () => {
  it('prefilters verified organizations by bounding box and blood group stock', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 'org-1',
        name: 'Central Blood Bank',
        type: 'BLOOD_BANK',
        phone: '033',
        address: 'Park St',
        city: 'Kolkata',
        state: 'WB',
        operatingHours: null,
        latitude: 22.55,
        longitude: 88.35,
        inventories: [{ bloodGroup: BloodGroup.O_POS, unitsAvailable: 8, status: 'LOW', updatedAt: new Date() }],
      },
    ]);
    const service = new NearbyService({ organization: { findMany } } as unknown as PrismaService);

    const result = await service.findBloodBanks(
      { kind: 'point', point: kolkata },
      { radiusKm: 10, limit: 5, minUnits: 2, bloodGroup: BloodGroup.O_POS },
    );

    const where = findMany.mock.calls[0]![0].where;
    expect(where.verificationStatus).toBe(VerificationStatus.VERIFIED);
    expect(where.latitude.gte).toBeLessThan(kolkata.latitude);
    expect(where.latitude.lte).toBeGreaterThan(kolkata.latitude);
    expect(where.longitude).toBeDefined();
    expect(where.inventories).toEqual({
      some: { unitsAvailable: { gte: 2 }, bloodGroup: BloodGroup.O_POS },
    });
    expect(result.items[0]).toMatchObject({ id: 'org-1', availability: [{ unitsAvailable: 8 }] });
    expect(result.items[0]!.distanceKm).toBeGreaterThan(0);
  });
});
