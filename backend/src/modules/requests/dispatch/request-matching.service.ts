import { Injectable } from '@nestjs/common';
import { compatibleDonorGroups } from '../../../common/blood/blood-compatibility.js';
import { boundingBoxAround, type GeoPoint } from '../../../common/geo/bounding-box.js';
import { calculateDistanceKm } from '../../../common/geo/haversine.js';
import {
  VerificationStatus,
  type BloodGroup,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { DONATION_COOLDOWN_DAYS } from '../../donations/donations.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_DONORS_PER_DISPATCH = 50;

/** The request fields matching depends on. */
export interface MatchableRequest {
  id: string;
  requesterId: string;
  bloodGroup: BloodGroup;
  city: string;
  latitude: number | null;
  longitude: number | null;
  targetOrganizationId: string | null;
}

export interface CandidateOrganization {
  id: string;
  name: string;
  distanceKm: number | null;
  stock: Array<{ bloodGroup: BloodGroup; unitsAvailable: number }>;
}

export interface EligibleDonor {
  donorId: string;
  userId: string;
  bloodGroup: BloodGroup;
  distanceKm: number | null;
}

function requestPoint(request: MatchableRequest): GeoPoint | null {
  return request.latitude !== null && request.longitude !== null
    ? { latitude: request.latitude, longitude: request.longitude }
    : null;
}

/**
 * Rows near the request: inside the radius's bounding box, or, for rows with
 * no coordinates, in the same city. Without request coordinates, same city only.
 */
function locationConditions(request: MatchableRequest, radiusKm: number) {
  const sameCity = { city: { equals: request.city, mode: 'insensitive' as const } };
  const point = requestPoint(request);
  if (!point) {
    return [sameCity];
  }
  const box = boundingBoxAround(point, radiusKm);
  const inBox = box.longitude
    ? { latitude: box.latitude, longitude: box.longitude }
    : { latitude: box.latitude };
  return [inBox, { latitude: null, ...sameCity }];
}

function distanceFrom(
  origin: GeoPoint | null,
  latitude: number | null,
  longitude: number | null,
): number | null {
  return origin && latitude !== null && longitude !== null
    ? calculateDistanceKm(origin.latitude, origin.longitude, latitude, longitude)
    : null;
}

/** Exact radius check; rows without a distance were already matched by city in SQL. */
function withinRadius(distanceKm: number | null, radiusKm: number) {
  return distanceKm === null || distanceKm <= radiusKm;
}

@Injectable()
export class RequestMatchingService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Verified organizations a request should reach: the explicit list when
   * given, otherwise those near the request plus its target organization.
   * Stock includes only groups the recipient can receive.
   */
  async findCandidateOrganizations(
    request: MatchableRequest,
    options: { radiusKm: number; organizationIds?: readonly string[] },
  ): Promise<CandidateOrganization[]> {
    const origin = requestPoint(request);
    const explicit = options.organizationIds && options.organizationIds.length > 0;
    const orgs = await this.prisma.organization.findMany({
      where: {
        verificationStatus: VerificationStatus.VERIFIED,
        ...(explicit
          ? { id: { in: [...options.organizationIds!] } }
          : {
              OR: [
                ...locationConditions(request, options.radiusKm),
                ...(request.targetOrganizationId ? [{ id: request.targetOrganizationId }] : []),
              ],
            }),
      },
      select: {
        id: true,
        name: true,
        latitude: true,
        longitude: true,
        inventories: {
          where: {
            bloodGroup: { in: compatibleDonorGroups(request.bloodGroup) },
            unitsAvailable: { gt: 0 },
          },
          select: { bloodGroup: true, unitsAvailable: true },
        },
      },
    });

    return orgs
      .map((org) => ({
        id: org.id,
        name: org.name,
        distanceKm: distanceFrom(origin, org.latitude, org.longitude),
        stock: org.inventories,
      }))
      .filter(
        (org) =>
          explicit ||
          org.id === request.targetOrganizationId ||
          withinRadius(org.distanceKm, options.radiusKm),
      );
  }

  /**
   * Registered, available donors who can give to this recipient now: past
   * the donation cooldown, never the requester, nearest and exact-group first.
   */
  async findEligibleDonors(
    request: MatchableRequest,
    options: { radiusKm: number },
  ): Promise<EligibleDonor[]> {
    const origin = requestPoint(request);
    const cooldownCutoff = new Date(Date.now() - DONATION_COOLDOWN_DAYS * DAY_MS);
    const donors = await this.prisma.donor.findMany({
      where: {
        bloodGroup: { in: compatibleDonorGroups(request.bloodGroup) },
        isAvailable: true,
        userId: { not: null },
        user: { isActive: true, id: { not: request.requesterId } },
        AND: [
          { OR: [{ lastDonationDate: null }, { lastDonationDate: { lte: cooldownCutoff } }] },
          { OR: locationConditions(request, options.radiusKm) },
        ],
      },
      select: {
        id: true,
        userId: true,
        bloodGroup: true,
        latitude: true,
        longitude: true,
      },
    });

    return donors
      .map((donor) => ({
        donorId: donor.id,
        userId: donor.userId!,
        bloodGroup: donor.bloodGroup,
        distanceKm: distanceFrom(origin, donor.latitude, donor.longitude),
      }))
      .filter((donor) => withinRadius(donor.distanceKm, options.radiusKm))
      .sort(
        (a, b) =>
          Number(b.bloodGroup === request.bloodGroup) - Number(a.bloodGroup === request.bloodGroup) ||
          (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
      )
      .slice(0, MAX_DONORS_PER_DISPATCH);
  }
}
