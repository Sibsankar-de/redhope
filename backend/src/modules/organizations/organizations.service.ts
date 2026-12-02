import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { calculateDistanceKm } from '../../common/geo/haversine.js';
import {
  AvailabilityStatus,
  BloodRequestStatus,
  CampRegistrationStatus,
  CampStatus,
  CampaignStatus,
  ResponseStatus,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from './organization-access.service.js';
import type {
  DiscoverOrganizationsQuery,
  OperationalReportQuery,
  SubmitVerificationDto,
  UpdateOrganizationDto,
} from './schemas/organizations.schemas.js';

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly orgAccess?: OrganizationAccessService,
  ) {}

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

  async getOperationalReport(actorId: string, query: OperationalReportQuery) {
    const organization = this.orgAccess
      ? (await this.orgAccess.resolveForUser(actorId, 'VIEW_REPORTS'))
          .organization
      : await this.prisma.organization.findUnique({
          where: { ownerId: actorId },
          select: { id: true, name: true },
        });

    if (!organization) {
      throw new NotFoundException('Organization profile not found');
    }

    const toDate = query.toDate ?? new Date();
    const fromDate =
      query.fromDate ??
      new Date(toDate.getTime() - 30 * 24 * 60 * 60 * 1000);
    const dateRange = { gte: fromDate, lte: toDate };

    const [
      responses,
      distributedCount,
      donations,
      camps,
      campaigns,
      inventories,
      inventoryUpdatesInPeriod,
    ] = await Promise.all([
      this.prisma.bloodRequestResponse.findMany({
        where: {
          organizationId: organization.id,
          createdAt: dateRange,
        },
        select: { status: true, unitsOffered: true },
      }),
      this.prisma.bloodRequestDistribution.count({
        where: {
          organizationId: organization.id,
          notifiedAt: dateRange,
        },
      }),
      this.prisma.donationRecord.findMany({
        where: {
          organizationId: organization.id,
          donationDate: dateRange,
        },
        select: { bloodGroup: true, unitsDonated: true },
      }),
      this.prisma.donationCamp.findMany({
        where: {
          organizationId: organization.id,
          startTime: dateRange,
        },
        select: {
          status: true,
          registrations: {
            select: { status: true },
          },
        },
      }),
      this.prisma.campaign.findMany({
        where: { organizationId: organization.id },
        select: { status: true, goalUnits: true, collectedUnits: true },
      }),
      this.prisma.bloodInventory.findMany({
        where: { organizationId: organization.id },
        select: { unitsAvailable: true, status: true },
      }),
      this.prisma.inventoryHistory.count({
        where: {
          organizationId: organization.id,
          createdAt: dateRange,
        },
      }),
    ]);

    const acceptedCount = responses.filter(
      (r) => r.status === ResponseStatus.ACCEPTED,
    ).length;
    const fulfilledCount = responses.filter(
      (r) => r.status === ResponseStatus.FULFILLED,
    ).length;
    const partiallyFulfilledCount = responses.filter(
      (r) => r.status === ResponseStatus.PARTIALLY_FULFILLED,
    ).length;
    const rejectedCount = responses.filter(
      (r) => r.status === ResponseStatus.REJECTED,
    ).length;

    const donationsByBloodGroup: Record<string, number> = {};
    let totalUnitsCollected = 0;
    for (const don of donations) {
      totalUnitsCollected += don.unitsDonated;
      donationsByBloodGroup[don.bloodGroup] =
        (donationsByBloodGroup[don.bloodGroup] ?? 0) + don.unitsDonated;
    }

    const allCampRegs = camps.flatMap((c) => c.registrations);

    return {
      organizationId: organization.id,
      period: { fromDate, toDate },
      requests: {
        distributedCount,
        totalResponded: responses.length,
        acceptedCount,
        fulfilledCount,
        partiallyFulfilledCount,
        rejectedCount,
        fulfilmentRate:
          responses.length > 0
            ? Number(
                (
                  ((fulfilledCount + partiallyFulfilledCount) /
                    responses.length) *
                  100
                ).toFixed(1),
              )
            : 0,
      },
      donations: {
        totalDonations: donations.length,
        totalUnitsCollected,
        byBloodGroup: donationsByBloodGroup,
      },
      camps: {
        totalCamps: camps.length,
        upcomingCamps: camps.filter((c) => c.status === CampStatus.UPCOMING)
          .length,
        completedCamps: camps.filter((c) => c.status === CampStatus.COMPLETED)
          .length,
        totalRegistrations: allCampRegs.length,
        checkedInCount: allCampRegs.filter(
          (r) =>
            r.status === CampRegistrationStatus.CHECKED_IN ||
            r.status === CampRegistrationStatus.DONATED,
        ).length,
        donatedAtCampCount: allCampRegs.filter(
          (r) => r.status === CampRegistrationStatus.DONATED,
        ).length,
      },
      campaigns: {
        totalCampaigns: campaigns.length,
        activeCampaigns: campaigns.filter(
          (c) => c.status === CampaignStatus.ACTIVE,
        ).length,
        totalGoalUnits: campaigns.reduce(
          (sum, c) => sum + (c.goalUnits ?? 0),
          0,
        ),
        totalCollectedUnits: campaigns.reduce(
          (sum, c) => sum + c.collectedUnits,
          0,
        ),
      },
      inventory: {
        totalUnitsAvailable: inventories.reduce(
          (sum, i) => sum + i.unitsAvailable,
          0,
        ),
        lowOrCriticalCount: inventories.filter(
          (i) =>
            i.status === AvailabilityStatus.LOW ||
            i.status === AvailabilityStatus.CRITICAL,
        ).length,
        outOfStockCount: inventories.filter(
          (i) => i.status === AvailabilityStatus.OUT_OF_STOCK,
        ).length,
        updatesInPeriod: inventoryUpdatesInPeriod,
      },
    };
  }
}
