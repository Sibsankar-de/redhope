import { Injectable, NotFoundException } from '@nestjs/common';
import { calculateDistanceKm } from '../../common/geo/haversine.js';
import {
  AvailabilityStatus,
  BloodRequestStatus,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  DiscoverOrganizationsQuery,
  SubmitVerificationDto,
  UpdateOrganizationDto,
} from './schemas/organizations.schemas.js';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyOrganization(ownerId: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { ownerId },
      include: {
        inventories: {
          orderBy: { bloodGroup: 'asc' },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization profile not found');
    }

    return organization;
  }

  async updateMyOrganization(ownerId: string, dto: UpdateOrganizationDto) {
    const existing = await this.prisma.organization.findUnique({
      where: { ownerId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Organization profile not found');
    }

    return this.prisma.organization.update({
      where: { id: existing.id },
      data: dto,
    });
  }

  async submitVerification(ownerId: string, dto: SubmitVerificationDto) {
    const existing = await this.prisma.organization.findUnique({
      where: { ownerId },
      select: { id: true, verificationStatus: true },
    });

    if (!existing) {
      throw new NotFoundException('Organization profile not found');
    }

    return this.prisma.organization.update({
      where: { id: existing.id },
      data: {
        verificationNotes: dto.verificationNotes,
        ...(existing.verificationStatus === VerificationStatus.REJECTED
          ? { verificationStatus: VerificationStatus.PENDING }
          : {}),
      },
    });
  }

  async getMyDashboard(ownerId: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { ownerId },
      select: {
        id: true,
        name: true,
        type: true,
        verificationStatus: true,
        city: true,
        state: true,
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization profile not found');
    }

    const [
      inventories,
      openRequestsInPlatform,
      targetedOpenRequests,
      totalResponsesSubmitted,
      managedDonorsCount,
      recentInventoryUpdates,
    ] = await Promise.all([
      this.prisma.bloodInventory.findMany({
        where: { organizationId: organization.id },
        orderBy: { bloodGroup: 'asc' },
      }),
      this.prisma.bloodRequest.count({
        where: { status: BloodRequestStatus.OPEN },
      }),
      this.prisma.bloodRequest.count({
        where: {
          targetOrganizationId: organization.id,
          status: BloodRequestStatus.OPEN,
        },
      }),
      this.prisma.bloodRequestResponse.count({
        where: { organizationId: organization.id },
      }),
      this.prisma.donor.count({
        where: { managedByOrgId: organization.id },
      }),
      this.prisma.inventoryHistory.findMany({
        where: { organizationId: organization.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    const totalUnitsAvailable = inventories.reduce(
      (sum, item) => sum + item.unitsAvailable,
      0,
    );
    const lowOrCriticalGroups = inventories
      .filter(
        (item) =>
          item.status === AvailabilityStatus.LOW ||
          item.status === AvailabilityStatus.CRITICAL,
      )
      .map((item) => item.bloodGroup);
    const outOfStockGroups = inventories
      .filter((item) => item.status === AvailabilityStatus.OUT_OF_STOCK)
      .map((item) => item.bloodGroup);

    return {
      organization,
      inventorySummary: {
        totalUnitsAvailable,
        lowOrCriticalGroups,
        outOfStockGroups,
        byBloodGroup: inventories,
      },
      requestsSummary: {
        openRequestsInPlatform,
        targetedOpenRequests,
        totalResponsesSubmitted,
      },
      donorsSummary: {
        managedDonorsCount,
      },
      recentInventoryUpdates,
    };
  }

  async discoverVerified(query: DiscoverOrganizationsQuery) {
    const hasCoords = query.lat !== undefined && query.lng !== undefined;

    const where = {
      verificationStatus: VerificationStatus.VERIFIED,
      ...(query.type ? { type: query.type } : {}),
      ...(query.city
        ? { city: { contains: query.city, mode: 'insensitive' as const } }
        : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' as const } },
              { address: { contains: query.q, mode: 'insensitive' as const } },
              { city: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const organizations = await this.prisma.organization.findMany({
      where,
      select: {
        id: true,
        name: true,
        type: true,
        description: true,
        phone: true,
        email: true,
        address: true,
        city: true,
        state: true,
        postalCode: true,
        latitude: true,
        longitude: true,
        operatingHours: true,
        verifiedAt: true,
      },
      orderBy: { name: 'asc' },
    });

    const withDistance = organizations
      .map((org) => {
        const distanceKm =
          hasCoords && org.latitude !== null && org.longitude !== null
            ? calculateDistanceKm(
                query.lat!,
                query.lng!,
                org.latitude,
                org.longitude,
              )
            : null;
        return { ...org, distanceKm };
      })
      .filter((org) => {
        if (!hasCoords) {
          return true;
        }
        return org.distanceKm !== null && org.distanceKm <= query.radiusKm;
      });

    if (hasCoords) {
      withDistance.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    }

    const total = withDistance.length;
    const start = (query.page - 1) * query.limit;
    const items = withDistance.slice(start, start + query.limit);

    return { items, total, page: query.page, limit: query.limit };
  }

  async getPublicOrganizationById(id: string) {
    const organization = await this.prisma.organization.findFirst({
      where: {
        id,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      select: {
        id: true,
        name: true,
        type: true,
        description: true,
        phone: true,
        email: true,
        address: true,
        city: true,
        state: true,
        postalCode: true,
        latitude: true,
        longitude: true,
        operatingHours: true,
        verifiedAt: true,
        inventories: {
          select: {
            bloodGroup: true,
            unitsAvailable: true,
            status: true,
            updatedAt: true,
          },
          orderBy: { bloodGroup: 'asc' },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException('Verified organization not found');
    }

    return organization;
  }
}
