import { Injectable } from '@nestjs/common';
import {
  boundingBoxAround,
  type GeoPoint,
} from '../../common/geo/bounding-box.js';
import { calculateDistanceKm } from '../../common/geo/haversine.js';
import {
  CampaignStatus,
  CampRegistrationStatus,
  CampStatus,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  BloodBankFilters,
  CampaignFilters,
  CampFilters,
  NearbyBloodBank,
  NearbyCamp,
  NearbyCampaign,
  NearbyOrigin,
  NearbyResult,
  NearbySearchWindow,
} from './nearby.types.js';

const DAY_MS = 24 * 60 * 60 * 1000;

type CoordinateWhere = {
  latitude: { gte: number; lte: number };
  longitude?: { gte: number; lte: number };
};

type CityWhere = { city: { contains: string; mode: 'insensitive' } };

function coordinateWhere(point: GeoPoint, radiusKm: number): CoordinateWhere {
  const box = boundingBoxAround(point, radiusKm);
  return box.longitude
    ? { latitude: box.latitude, longitude: box.longitude }
    : { latitude: box.latitude };
}

function cityWhere(city: string): CityWhere {
  return { city: { contains: city, mode: 'insensitive' } };
}

function locationWhere(
  origin: NearbyOrigin,
  radiusKm: number,
): CoordinateWhere | CityWhere {
  return origin.kind === 'point'
    ? coordinateWhere(origin.point, radiusKm)
    : cityWhere(origin.city);
}

/**
 * Applies the exact radius check and distance ordering for coordinate searches.
 * City searches keep the database order, since there is no reference point.
 */
export function rankByDistance<T>(
  rows: readonly T[],
  origin: NearbyOrigin,
  window: NearbySearchWindow,
  locate: (row: T) => GeoPoint | null,
): Array<{ row: T; distanceKm: number | null }> {
  if (origin.kind === 'city') {
    return rows.slice(0, window.limit).map((row) => ({ row, distanceKm: null }));
  }

  return rows
    .flatMap((row) => {
      const point = locate(row);
      if (!point) return [];
      const distanceKm = calculateDistanceKm(
        origin.point.latitude,
        origin.point.longitude,
        point.latitude,
        point.longitude,
      );
      return distanceKm <= window.radiusKm ? [{ row, distanceKm }] : [];
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, window.limit);
}

function toPoint(
  latitude: number | null,
  longitude: number | null,
): GeoPoint | null {
  return latitude !== null && longitude !== null
    ? { latitude, longitude }
    : null;
}

@Injectable()
export class NearbyService {
  constructor(private readonly prisma: PrismaService) {}

  async findBloodBanks(
    origin: NearbyOrigin,
    filters: BloodBankFilters,
  ): Promise<NearbyResult<NearbyBloodBank>> {
    const stockFilter = {
      unitsAvailable: { gte: filters.minUnits },
      ...(filters.bloodGroup ? { bloodGroup: filters.bloodGroup } : {}),
    };

    const rows = await this.prisma.organization.findMany({
      where: {
        verificationStatus: VerificationStatus.VERIFIED,
        ...(filters.type ? { type: filters.type } : {}),
        ...locationWhere(origin, filters.radiusKm),
        ...(filters.bloodGroup ? { inventories: { some: stockFilter } } : {}),
      },
      select: {
        id: true,
        name: true,
        type: true,
        phone: true,
        address: true,
        city: true,
        state: true,
        operatingHours: true,
        latitude: true,
        longitude: true,
        inventories: {
          where: stockFilter,
          select: {
            bloodGroup: true,
            unitsAvailable: true,
            status: true,
            updatedAt: true,
          },
          orderBy: { bloodGroup: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    const items = rankByDistance(rows, origin, filters, (org) =>
      toPoint(org.latitude, org.longitude),
    ).map(({ row: { inventories, ...org }, distanceKm }) => ({
      ...org,
      distanceKm,
      availability: inventories,
    }));

    return { origin, radiusKm: filters.radiusKm, items };
  }

  async findCamps(
    origin: NearbyOrigin,
    filters: CampFilters,
  ): Promise<NearbyResult<NearbyCamp>> {
    const now = new Date();
    const rows = await this.prisma.donationCamp.findMany({
      where: {
        status: { in: [CampStatus.UPCOMING, CampStatus.ONGOING] },
        endTime: { gte: now },
        ...(filters.withinDays
          ? {
              startTime: {
                lte: new Date(now.getTime() + filters.withinDays * DAY_MS),
              },
            }
          : {}),
        ...locationWhere(origin, filters.radiusKm),
      },
      select: {
        id: true,
        title: true,
        venueName: true,
        address: true,
        city: true,
        state: true,
        latitude: true,
        longitude: true,
        startTime: true,
        endTime: true,
        status: true,
        capacity: true,
        contactPhone: true,
        organization: { select: { id: true, name: true } },
        _count: {
          select: {
            registrations: {
              where: { status: { not: CampRegistrationStatus.CANCELLED } },
            },
          },
        },
      },
      orderBy: { startTime: 'asc' },
    });

    const items = rankByDistance(rows, origin, filters, (camp) =>
      toPoint(camp.latitude, camp.longitude),
    ).map(
      ({ row: { _count, latitude: _lat, longitude: _lng, ...camp }, distanceKm }) => ({
        ...camp,
        spotsRemaining:
          camp.capacity !== null
            ? Math.max(0, camp.capacity - _count.registrations)
            : null,
        distanceKm,
      }),
    );

    return { origin, radiusKm: filters.radiusKm, items };
  }

  /**
   * Campaigns carry no coordinates of their own, so coordinate searches locate
   * them by their organizing organization; city searches match either.
   */
  async findCampaigns(
    origin: NearbyOrigin,
    filters: CampaignFilters,
  ): Promise<NearbyResult<NearbyCampaign>> {
    const rows = await this.prisma.campaign.findMany({
      where: {
        status: CampaignStatus.ACTIVE,
        endDate: { gte: new Date() },
        ...(filters.bloodGroup
          ? {
              AND: [
                {
                  OR: [
                    { targetBloodGroup: filters.bloodGroup },
                    { targetBloodGroup: null },
                  ],
                },
              ],
            }
          : {}),
        ...(origin.kind === 'point'
          ? {
              organization: coordinateWhere(origin.point, filters.radiusKm),
            }
          : {
              OR: [
                cityWhere(origin.city),
                { organization: cityWhere(origin.city) },
              ],
            }),
      },
      select: {
        id: true,
        title: true,
        description: true,
        initiativeType: true,
        targetBloodGroup: true,
        goalUnits: true,
        collectedUnits: true,
        city: true,
        state: true,
        startDate: true,
        endDate: true,
        isRuralOutreach: true,
        organization: {
          select: {
            id: true,
            name: true,
            city: true,
            latitude: true,
            longitude: true,
          },
        },
        _count: { select: { participants: true } },
      },
      orderBy: { startDate: 'asc' },
    });

    const items = rankByDistance(rows, origin, filters, (campaign) =>
      toPoint(campaign.organization.latitude, campaign.organization.longitude),
    ).map(({ row: { _count, organization, ...campaign }, distanceKm }) => ({
      ...campaign,
      participantsCount: _count.participants,
      organization: {
        id: organization.id,
        name: organization.name,
        city: organization.city,
      },
      distanceKm,
    }));

    return { origin, radiusKm: filters.radiusKm, items };
  }
}
