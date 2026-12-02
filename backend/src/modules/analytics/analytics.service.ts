import { BadRequestException, Injectable } from '@nestjs/common';
import {
  AvailabilityStatus,
  CampRegistrationStatus,
  PartnershipStatus,
  ResponseStatus,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type {
  AnalyticsWindowQuery,
  CreateInventoryLotDto,
  ExpiringInventoryQuery,
  ListInventoryLotsQuery,
} from './schemas/analytics.schemas.js';

export type FreshnessLevel = 'FRESH' | 'AGING' | 'STALE' | 'UNKNOWN';

export function classifyFreshness(
  updatedAt: Date | null | undefined,
  now = new Date(),
): { level: FreshnessLevel; ageHours: number | null } {
  if (!updatedAt) {
    return { level: 'UNKNOWN', ageHours: null };
  }
  const ageHours = Math.max(
    0,
    Math.round(((now.getTime() - updatedAt.getTime()) / 3_600_000) * 10) / 10,
  );
  if (ageHours <= 24) return { level: 'FRESH', ageHours };
  if (ageHours <= 72) return { level: 'AGING', ageHours };
  return { level: 'STALE', ageHours };
}

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgAccess: OrganizationAccessService,
  ) {}

  private resolveWindow(query: AnalyticsWindowQuery) {
    const toDate = query.toDate ?? new Date();
    const fromDate =
      query.fromDate ??
      new Date(toDate.getTime() - query.days * 24 * 60 * 60 * 1000);
    if (fromDate > toDate) {
      throw new BadRequestException('fromDate must be before or equal to toDate');
    }
    return { fromDate, toDate, days: query.days };
  }

  async getOrganizationOverview(actorId: string, query: AnalyticsWindowQuery) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );
    const { fromDate, toDate } = this.resolveWindow(query);
    const dateRange = { gte: fromDate, lte: toDate };
    const now = new Date();

    const [
      inventories,
      distributedCount,
      responses,
      donations,
      camps,
      campaignsCount,
      volunteerCount,
      activePartnershipsCount,
    ] = await Promise.all([
      this.prisma.bloodInventory.findMany({
        where: { organizationId: organization.id },
        select: {
          bloodGroup: true,
          unitsAvailable: true,
          status: true,
          updatedAt: true,
        },
      }),
      this.prisma.bloodRequestDistribution.count({
        where: { organizationId: organization.id, notifiedAt: dateRange },
      }),
      this.prisma.bloodRequestResponse.findMany({
        where: { organizationId: organization.id, createdAt: dateRange },
        select: { status: true, unitsOffered: true },
      }),
      this.prisma.donationRecord.findMany({
        where: { organizationId: organization.id, donationDate: dateRange },
        select: { donorId: true, unitsDonated: true, verifiedByOrg: true },
      }),
      this.prisma.donationCamp.findMany({
        where: { organizationId: organization.id, startTime: dateRange },
        select: {
          capacity: true,
          registrations: { select: { status: true } },
        },
      }),
      this.prisma.campaign.count({
        where: { organizationId: organization.id, startDate: dateRange },
      }),
      this.prisma.volunteerParticipation.count({
        where: { organizationId: organization.id },
      }),
      this.prisma.organizationPartnership.count({
        where: {
          status: PartnershipStatus.ACTIVE,
          OR: [
            { initiatorOrgId: organization.id },
            { receiverOrgId: organization.id },
          ],
        },
      }),
    ]);

    const totalUnitsAvailable = inventories.reduce(
      (sum, row) => sum + row.unitsAvailable,
      0,
    );
    const criticalOrOutOfStock = inventories.filter(
      (row) =>
        row.status === AvailabilityStatus.CRITICAL ||
        row.status === AvailabilityStatus.OUT_OF_STOCK,
    ).length;

    const latestInventoryUpdate = inventories.reduce<Date | null>(
      (latest, row) =>
        !latest || row.updatedAt > latest ? row.updatedAt : latest,
      null,
    );
    const freshness = classifyFreshness(latestInventoryUpdate, now);

    const fulfilledResponses = responses.filter(
      (r) =>
        r.status === ResponseStatus.FULFILLED ||
        r.status === ResponseStatus.PARTIALLY_FULFILLED,
    ).length;
    const responseRatePct =
      distributedCount > 0
        ? Math.min(100, Math.round((responses.length / distributedCount) * 100))
        : responses.length > 0
          ? 100
          : 0;
    const fulfilmentRatePct =
      responses.length > 0
        ? Math.round((fulfilledResponses / responses.length) * 100)
        : 0;

    const totalRegistrations = camps.reduce(
      (sum, camp) => sum + camp.registrations.length,
      0,
    );
    const convertedRegistrations = camps.reduce(
      (sum, camp) =>
        sum +
        camp.registrations.filter(
          (r) =>
            r.status === CampRegistrationStatus.CHECKED_IN ||
            r.status === CampRegistrationStatus.DONATED,
        ).length,
      0,
    );
    const campConversionRatePct =
      totalRegistrations > 0
        ? Math.round((convertedRegistrations / totalRegistrations) * 100)
        : 0;

    return {
      organizationId: organization.id,
      organizationName: organization.name,
      period: { fromDate, toDate },
      inventory: {
        totalUnitsAvailable,
        criticalOrOutOfStockGroups: criticalOrOutOfStock,
        freshnessLevel: freshness.level,
        lastUpdatedAgeHours: freshness.ageHours,
      },
      requests: {
        distributedCount,
        responsesCount: responses.length,
        fulfilledResponses,
        responseRatePct,
        fulfilmentRatePct,
      },
      donations: {
        totalRecords: donations.length,
        totalUnitsCollected: donations.reduce(
          (sum, d) => sum + d.unitsDonated,
          0,
        ),
        verifiedRecords: donations.filter((d) => d.verifiedByOrg).length,
        uniqueDonors: new Set(donations.map((d) => d.donorId)).size,
      },
      camps: {
        totalCamps: camps.length,
        totalRegistrations,
        convertedRegistrations,
        conversionRatePct: campConversionRatePct,
      },
      ecosystem: {
        campaignsCount,
        volunteerCount,
        activePartnershipsCount,
      },
    };
  }

  async getInventoryTrends(actorId: string, query: AnalyticsWindowQuery) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );
    const { fromDate, toDate } = this.resolveWindow(query);

    const [inventories, history] = await Promise.all([
      this.prisma.bloodInventory.findMany({
        where: {
          organizationId: organization.id,
          ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
        },
        orderBy: { bloodGroup: 'asc' },
      }),
      this.prisma.inventoryHistory.findMany({
        where: {
          organizationId: organization.id,
          createdAt: { gte: fromDate, lte: toDate },
          ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
        },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const dailyMap = new Map<
      string,
      {
        date: string;
        inflowUnits: number;
        outflowUnits: number;
        netDelta: number;
        updatesCount: number;
      }
    >();

    const groupMovementMap = new Map<
      string,
      { inflowUnits: number; outflowUnits: number; netDelta: number; updatesCount: number }
    >();

    for (const entry of history) {
      const dateKey = entry.createdAt.toISOString().slice(0, 10);
      const dayBucket = dailyMap.get(dateKey) ?? {
        date: dateKey,
        inflowUnits: 0,
        outflowUnits: 0,
        netDelta: 0,
        updatesCount: 0,
      };
      const groupBucket = groupMovementMap.get(entry.bloodGroup) ?? {
        inflowUnits: 0,
        outflowUnits: 0,
        netDelta: 0,
        updatesCount: 0,
      };

      if (entry.changeDelta > 0) {
        dayBucket.inflowUnits += entry.changeDelta;
        groupBucket.inflowUnits += entry.changeDelta;
      } else if (entry.changeDelta < 0) {
        dayBucket.outflowUnits += Math.abs(entry.changeDelta);
        groupBucket.outflowUnits += Math.abs(entry.changeDelta);
      }
      dayBucket.netDelta += entry.changeDelta;
      dayBucket.updatesCount += 1;
      groupBucket.netDelta += entry.changeDelta;
      groupBucket.updatesCount += 1;

      dailyMap.set(dateKey, dayBucket);
      groupMovementMap.set(entry.bloodGroup, groupBucket);
    }

    const byBloodGroup = inventories.map((inv) => {
      const movement = groupMovementMap.get(inv.bloodGroup) ?? {
        inflowUnits: 0,
        outflowUnits: 0,
        netDelta: 0,
        updatesCount: 0,
      };
      return {
        bloodGroup: inv.bloodGroup,
        currentUnits: inv.unitsAvailable,
        status: inv.status,
        ...movement,
      };
    });

    return {
      organizationId: organization.id,
      period: { fromDate, toDate },
      dailyTrends: [...dailyMap.values()],
      byBloodGroup,
    };
  }

  async createInventoryLot(actorId: string, dto: CreateInventoryLotDto) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_INVENTORY',
    );
    const collectedAt = dto.collectedAt ?? new Date();
    if (dto.expiresAt <= collectedAt) {
      throw new BadRequestException('expiresAt must be after collectedAt');
    }

    return this.prisma.inventoryLot.create({
      data: {
        organizationId: organization.id,
        bloodGroup: dto.bloodGroup,
        units: dto.units,
        lotCode: dto.lotCode,
        collectedAt,
        expiresAt: dto.expiresAt,
        notes: dto.notes,
      },
    });
  }

  async listInventoryLots(actorId: string, query: ListInventoryLotsQuery) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );
    const cutoff =
      query.expiringWithinDays !== undefined
        ? new Date(Date.now() + query.expiringWithinDays * 24 * 60 * 60 * 1000)
        : undefined;

    return this.prisma.inventoryLot.findMany({
      where: {
        organizationId: organization.id,
        ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
        ...(cutoff ? { expiresAt: { lte: cutoff } } : {}),
      },
      orderBy: { expiresAt: 'asc' },
    });
  }

  async getExpiringInventory(actorId: string, query: ExpiringInventoryQuery) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );
    const now = new Date();
    const horizon = new Date(
      now.getTime() + query.withinDays * 24 * 60 * 60 * 1000,
    );

    const [lots, inventories] = await Promise.all([
      this.prisma.inventoryLot.findMany({
        where: {
          organizationId: organization.id,
          expiresAt: { lte: horizon },
        },
        orderBy: { expiresAt: 'asc' },
      }),
      this.prisma.bloodInventory.findMany({
        where: {
          organizationId: organization.id,
          unitsAvailable: { gt: 0 },
        },
      }),
    ]);

    const expiredLots = lots.filter((lot) => lot.expiresAt <= now);
    const expiringSoonLots = lots.filter((lot) => lot.expiresAt > now);

    const agingThresholdMs = 21 * 24 * 60 * 60 * 1000;
    const agingStockAlerts = inventories
      .filter((inv) => now.getTime() - inv.updatedAt.getTime() >= agingThresholdMs)
      .map((inv) => ({
        bloodGroup: inv.bloodGroup,
        unitsAvailable: inv.unitsAvailable,
        lastUpdatedAt: inv.updatedAt,
        daysSinceUpdate: Math.floor(
          (now.getTime() - inv.updatedAt.getTime()) / (24 * 60 * 60 * 1000),
        ),
      }));

    return {
      organizationId: organization.id,
      withinDays: query.withinDays,
      expiredLots,
      expiringSoonLots,
      totalExpiringUnits: expiringSoonLots.reduce((sum, l) => sum + l.units, 0),
      totalExpiredUnits: expiredLots.reduce((sum, l) => sum + l.units, 0),
      agingStockAlerts,
    };
  }

  async getDonationStatistics(actorId: string, query: AnalyticsWindowQuery) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );
    const { fromDate, toDate } = this.resolveWindow(query);

    const donations = await this.prisma.donationRecord.findMany({
      where: {
        organizationId: organization.id,
        donationDate: { gte: fromDate, lte: toDate },
        ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
      },
      orderBy: { donationDate: 'asc' },
    });

    const donorCounts = new Map<string, number>();
    const byBloodGroup = new Map<string, { donations: number; units: number }>();
    const dailyMap = new Map<string, { date: string; donations: number; units: number }>();

    for (const d of donations) {
      donorCounts.set(d.donorId, (donorCounts.get(d.donorId) ?? 0) + 1);

      const bg = byBloodGroup.get(d.bloodGroup) ?? { donations: 0, units: 0 };
      bg.donations += 1;
      bg.units += d.unitsDonated;
      byBloodGroup.set(d.bloodGroup, bg);

      const day = d.donationDate.toISOString().slice(0, 10);
      const dayEntry = dailyMap.get(day) ?? { date: day, donations: 0, units: 0 };
      dayEntry.donations += 1;
      dayEntry.units += d.unitsDonated;
      dailyMap.set(day, dayEntry);
    }

    const repeatDonorsCount = [...donorCounts.values()].filter(
      (count) => count >= 2,
    ).length;

    return {
      organizationId: organization.id,
      period: { fromDate, toDate },
      totalDonations: donations.length,
      totalUnits: donations.reduce((sum, d) => sum + d.unitsDonated, 0),
      verifiedCount: donations.filter((d) => d.verifiedByOrg).length,
      uniqueDonorsCount: donorCounts.size,
      repeatDonorsCount,
      byBloodGroup: Object.fromEntries(byBloodGroup),
      dailyTrend: [...dailyMap.values()],
    };
  }

  async getRequestFulfilmentAnalytics(
    actorId: string,
    query: AnalyticsWindowQuery,
  ) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );
    const { fromDate, toDate } = this.resolveWindow(query);

    const [distributions, responses] = await Promise.all([
      this.prisma.bloodRequestDistribution.findMany({
        where: {
          organizationId: organization.id,
          notifiedAt: { gte: fromDate, lte: toDate },
        },
        select: {
          status: true,
          notifiedAt: true,
          respondedAt: true,
        },
      }),
      this.prisma.bloodRequestResponse.findMany({
        where: {
          organizationId: organization.id,
          createdAt: { gte: fromDate, lte: toDate },
        },
        select: {
          status: true,
          unitsOffered: true,
          request: { select: { bloodGroup: true, urgency: true } },
        },
      }),
    ]);

    const responseTimesMinutes = distributions
      .filter((d) => d.respondedAt !== null)
      .map(
        (d) =>
          Math.max(0, d.respondedAt!.getTime() - d.notifiedAt.getTime()) /
          60_000,
      );

    const averageResponseMinutes =
      responseTimesMinutes.length > 0
        ? Math.round(
            responseTimesMinutes.reduce((a, b) => a + b, 0) /
              responseTimesMinutes.length,
          )
        : null;

    const byStatus: Record<string, number> = {};
    const byUrgency: Record<string, number> = {};
    for (const r of responses) {
      byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
      byUrgency[r.request.urgency] = (byUrgency[r.request.urgency] ?? 0) + 1;
    }

    return {
      organizationId: organization.id,
      period: { fromDate, toDate },
      distributedCount: distributions.length,
      responsesCount: responses.length,
      totalUnitsOffered: responses.reduce((sum, r) => sum + r.unitsOffered, 0),
      averageResponseMinutes,
      byStatus,
      byUrgency,
    };
  }

  async getCampAnalytics(actorId: string, query: AnalyticsWindowQuery) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );
    const { fromDate, toDate } = this.resolveWindow(query);

    const camps = await this.prisma.donationCamp.findMany({
      where: {
        organizationId: organization.id,
        startTime: { gte: fromDate, lte: toDate },
      },
      include: {
        registrations: { select: { status: true } },
      },
      orderBy: { startTime: 'desc' },
    });

    const campBreakdowns = camps.map((camp) => {
      const total = camp.registrations.length;
      const checkedIn = camp.registrations.filter(
        (r) =>
          r.status === CampRegistrationStatus.CHECKED_IN ||
          r.status === CampRegistrationStatus.DONATED,
      ).length;
      const donated = camp.registrations.filter(
        (r) => r.status === CampRegistrationStatus.DONATED,
      ).length;

      return {
        campId: camp.id,
        title: camp.title,
        status: camp.status,
        isRuralOutreach: camp.isRuralOutreach,
        capacity: camp.capacity,
        registrations: total,
        checkedIn,
        donated,
        capacityUtilizationPct:
          camp.capacity && camp.capacity > 0
            ? Math.min(100, Math.round((total / camp.capacity) * 100))
            : null,
        donationConversionPct:
          total > 0 ? Math.round((donated / total) * 100) : 0,
      };
    });

    return {
      organizationId: organization.id,
      period: { fromDate, toDate },
      totalCamps: camps.length,
      ruralOutreachCamps: camps.filter((c) => c.isRuralOutreach).length,
      camps: campBreakdowns,
    };
  }

  async getCommunityActivityReport(
    actorId: string,
    query: AnalyticsWindowQuery,
  ) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );
    const { fromDate, toDate } = this.resolveWindow(query);

    const [campaigns, volunteers] = await Promise.all([
      this.prisma.campaign.findMany({
        where: {
          organizationId: organization.id,
          startDate: { gte: fromDate, lte: toDate },
        },
        include: {
          _count: { select: { participants: true } },
        },
      }),
      this.prisma.volunteerParticipation.findMany({
        where: {
          organizationId: organization.id,
          createdAt: { gte: fromDate, lte: toDate },
        },
      }),
    ]);

    return {
      organizationId: organization.id,
      period: { fromDate, toDate },
      campaigns: {
        total: campaigns.length,
        ruralOutreachCount: campaigns.filter((c) => c.isRuralOutreach).length,
        totalParticipants: campaigns.reduce(
          (sum, c) => sum + c._count.participants,
          0,
        ),
        totalGoalUnits: campaigns.reduce(
          (sum, c) => sum + (c.goalUnits ?? 0),
          0,
        ),
        totalCollectedUnits: campaigns.reduce(
          (sum, c) => sum + c.collectedUnits,
          0,
        ),
      },
      volunteers: {
        totalApplications: volunteers.length,
        ruralOutreachVolunteers: volunteers.filter((v) => v.isRuralOutreach)
          .length,
        totalHoursLogged: volunteers.reduce((sum, v) => sum + v.hoursLogged, 0),
      },
    };
  }

  async getEcosystemOverview() {
    const [
      verifiedOrganizations,
      activePartnerships,
      verifiedDonors,
      fulfilledRequests,
      ruralCamps,
      ruralCampaigns,
      activeExternalSources,
    ] = await Promise.all([
      this.prisma.organization.count({
        where: { verificationStatus: VerificationStatus.VERIFIED },
      }),
      this.prisma.organizationPartnership.count({
        where: { status: PartnershipStatus.ACTIVE },
      }),
      this.prisma.donor.count({
        where: { isVerifiedDonor: true },
      }),
      this.prisma.bloodRequest.count({
        where: { status: 'FULFILLED' },
      }),
      this.prisma.donationCamp.count({
        where: { isRuralOutreach: true },
      }),
      this.prisma.campaign.count({
        where: { isRuralOutreach: true },
      }),
      this.prisma.externalAvailabilitySource.count({
        where: { isActive: true },
      }),
    ]);

    return {
      verifiedOrganizations,
      activePartnerships,
      verifiedDonors,
      fulfilledRequests,
      ruralOutreach: {
        camps: ruralCamps,
        campaigns: ruralCampaigns,
      },
      activeExternalSources,
    };
  }
}
