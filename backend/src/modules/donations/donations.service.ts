import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import type { PaginationQuery } from '../../common/schemas/common.schemas.js';
import {
  MilestoneTier,
  NotificationType,
  UserRole,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type {
  CreateDonationDto,
  ListDonationsQuery,
  LogMyDonationDto,
  UpdateDonationDto,
} from './schemas/donations.schemas.js';

export const DONATION_COOLDOWN_DAYS = 90;

export interface MilestoneDefinition {
  tier: MilestoneTier;
  minDonations: number;
  title: string;
  description: string;
}

export const MILESTONE_DEFINITIONS: readonly MilestoneDefinition[] = [
  {
    tier: MilestoneTier.FIRST_DROP,
    minDonations: 1,
    title: 'First Drop',
    description: 'Completed your first blood donation',
  },
  {
    tier: MilestoneTier.LIFESAVER_BRONZE,
    minDonations: 3,
    title: 'Bronze Lifesaver',
    description: 'Completed 3 blood donations',
  },
  {
    tier: MilestoneTier.LIFESAVER_SILVER,
    minDonations: 5,
    title: 'Silver Lifesaver',
    description: 'Completed 5 blood donations',
  },
  {
    tier: MilestoneTier.LIFESAVER_GOLD,
    minDonations: 10,
    title: 'Gold Lifesaver',
    description: 'Completed 10 blood donations',
  },
  {
    tier: MilestoneTier.HERO_PLATINUM,
    minDonations: 25,
    title: 'Platinum Hero',
    description: 'Completed 25 blood donations',
  },
];

export function computeEligibility(lastDonationDate: Date | null) {
  if (!lastDonationDate) {
    return {
      isEligible: true,
      nextEligibleDate: null as Date | null,
      daysRemaining: 0,
    };
  }

  const nextEligibleDate = new Date(
    lastDonationDate.getTime() + DONATION_COOLDOWN_DAYS * 24 * 60 * 60 * 1000,
  );
  const diffMs = nextEligibleDate.getTime() - Date.now();
  const daysRemaining = diffMs > 0 ? Math.ceil(diffMs / (24 * 60 * 60 * 1000)) : 0;

  return {
    isEligible: daysRemaining === 0,
    nextEligibleDate,
    daysRemaining,
  };
}

@Injectable()
export class DonationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgAccess: OrganizationAccessService,
    private readonly notifications: NotificationsService,
  ) {}

  async recordDonation(actor: AuthenticatedUser, dto: CreateDonationDto) {
    let organizationId: string | null = null;
    if (actor.role === UserRole.ORGANIZATION) {
      const { organization } = await this.orgAccess.resolveForUser(
        actor.id,
        'MANAGE_DONATIONS',
      );
      organizationId = organization.id;
    }

    const donor = await this.prisma.donor.findUnique({
      where: { id: dto.donorId },
      select: {
        id: true,
        userId: true,
        bloodGroup: true,
        lastDonationDate: true,
      },
    });

    if (!donor) {
      throw new NotFoundException('Donor not found');
    }

    const donationDate = dto.donationDate ?? new Date();

    return this.persistDonationAndMilestones({
      donor,
      bloodGroup: dto.bloodGroup ?? donor.bloodGroup,
      unitsDonated: dto.unitsDonated,
      donationDate,
      organizationId,
      requestId: dto.requestId,
      campId: dto.campId,
      notes: dto.notes,
      verifiedByOrg: dto.verifiedByOrg,
      recordedById: actor.id,
    });
  }

  async logMyDonation(userId: string, dto: LogMyDonationDto) {
    const donor = await this.prisma.donor.findUnique({
      where: { userId },
      select: {
        id: true,
        userId: true,
        bloodGroup: true,
        lastDonationDate: true,
      },
    });

    if (!donor) {
      throw new NotFoundException('Donor profile not found');
    }

    const noteParts = [
      dto.organizationName,
      dto.city,
      dto.campName ? `Camp: ${dto.campName}` : undefined,
      dto.notes,
    ]
      .map((part) => part?.trim())
      .filter((part): part is string => Boolean(part));

    return this.persistDonationAndMilestones({
      donor,
      bloodGroup: dto.bloodGroup ?? donor.bloodGroup,
      unitsDonated: dto.unitsDonated,
      donationDate: dto.donationDate ?? new Date(),
      notes: noteParts.length > 0 ? noteParts.join(' • ').slice(0, 500) : undefined,
      verifiedByOrg: false,
      recordedById: userId,
    });
  }

  private async persistDonationAndMilestones(input: {
    donor: {
      id: string;
      userId: string | null;
      lastDonationDate: Date | null;
    };
    bloodGroup: CreateDonationDto['bloodGroup'];
    unitsDonated: number;
    donationDate: Date;
    organizationId?: string | null;
    requestId?: string;
    campId?: string;
    notes?: string;
    verifiedByOrg: boolean;
    recordedById: string;
  }) {
    const { donor, donationDate } = input;

    const { record, newMilestones } = await this.prisma.$transaction(
      async (tx) => {
        const created = await tx.donationRecord.create({
          data: {
            donorId: donor.id,
            organizationId: input.organizationId ?? null,
            requestId: input.requestId,
            campId: input.campId,
            bloodGroup: input.bloodGroup!,
            unitsDonated: input.unitsDonated,
            donationDate,
            notes: input.notes,
            verifiedByOrg: input.verifiedByOrg,
            recordedById: input.recordedById,
          },
          include: {
            organization: {
              select: { id: true, name: true, city: true, state: true },
            },
            camp: {
              select: { id: true, title: true, venueName: true },
            },
          },
        });

        if (
          !donor.lastDonationDate ||
          donationDate > donor.lastDonationDate
        ) {
          await tx.donor.update({
            where: { id: donor.id },
            data: { lastDonationDate: donationDate },
          });
        }

        const totalDonations = await tx.donationRecord.count({
          where: { donorId: donor.id },
        });
        const existingMilestones = await tx.donorMilestone.findMany({
          where: { donorId: donor.id },
          select: { tier: true },
        });
        const earnedSet = new Set(existingMilestones.map((m) => m.tier));

        const newlyEarned: MilestoneDefinition[] = [];
        for (const def of MILESTONE_DEFINITIONS) {
          if (totalDonations >= def.minDonations && !earnedSet.has(def.tier)) {
            await tx.donorMilestone.create({
              data: {
                donorId: donor.id,
                tier: def.tier,
                title: def.title,
                description: def.description,
              },
            });
            newlyEarned.push(def);
          }
        }

        return { record: created, newMilestones: newlyEarned };
      },
    );

    if (donor.userId && newMilestones.length > 0) {
      const latest = newMilestones[newMilestones.length - 1];
      await this.notifications.notifyUser({
        userId: donor.userId,
        type: NotificationType.MILESTONE_EARNED,
        title: `Milestone unlocked: ${latest.title}`,
        message: latest.description,
        referenceId: record.id,
      });
    }

    return { record, newMilestones };
  }

  async listDonations(actor: AuthenticatedUser, query: ListDonationsQuery) {
    let organizationId: string | undefined;
    if (actor.role === UserRole.ORGANIZATION) {
      const { organization } = await this.orgAccess.resolveForUser(
        actor.id,
        'MANAGE_DONATIONS',
      );
      organizationId = organization.id;
    }

    const where = {
      ...(organizationId ? { organizationId } : {}),
      ...(query.donorId ? { donorId: query.donorId } : {}),
      ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
      ...(query.campId ? { campId: query.campId } : {}),
      ...(query.fromDate || query.toDate
        ? {
            donationDate: {
              ...(query.fromDate ? { gte: query.fromDate } : {}),
              ...(query.toDate ? { lte: query.toDate } : {}),
            },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.donationRecord.findMany({
        where,
        include: {
          donor: {
            select: {
              id: true,
              fullName: true,
              bloodGroup: true,
              phone: true,
            },
          },
          organization: {
            select: { id: true, name: true },
          },
        },
        orderBy: { donationDate: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.donationRecord.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async updateDonation(
    actor: AuthenticatedUser,
    donationId: string,
    dto: UpdateDonationDto,
  ) {
    const existing = await this.prisma.donationRecord.findUnique({
      where: { id: donationId },
      select: { id: true, organizationId: true },
    });

    if (!existing) {
      throw new NotFoundException('Donation record not found');
    }

    if (actor.role === UserRole.ORGANIZATION) {
      const { organization } = await this.orgAccess.resolveForUser(
        actor.id,
        'MANAGE_DONATIONS',
      );
      if (existing.organizationId !== organization.id) {
        throw new ForbiddenException(
          'You can only update donation records belonging to your organization',
        );
      }
    }

    return this.prisma.donationRecord.update({
      where: { id: existing.id },
      data: dto,
    });
  }

  async listMyDonations(userId: string, query: PaginationQuery) {
    const donor = await this.prisma.donor.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!donor) {
      throw new NotFoundException('Donor profile not found');
    }

    const where = { donorId: donor.id };
    const [items, total] = await Promise.all([
      this.prisma.donationRecord.findMany({
        where,
        include: {
          organization: {
            select: { id: true, name: true, city: true, state: true },
          },
          camp: {
            select: { id: true, title: true, venueName: true },
          },
        },
        orderBy: { donationDate: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.donationRecord.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async getMyMilestonesAndEligibility(userId: string) {
    const donor = await this.prisma.donor.findUnique({
      where: { userId },
      select: {
        id: true,
        bloodGroup: true,
        isAvailable: true,
        lastDonationDate: true,
      },
    });

    if (!donor) {
      throw new NotFoundException('Donor profile not found');
    }

    const [aggregate, milestones] = await Promise.all([
      this.prisma.donationRecord.aggregate({
        where: { donorId: donor.id },
        _count: { id: true },
        _sum: { unitsDonated: true },
      }),
      this.prisma.donorMilestone.findMany({
        where: { donorId: donor.id },
        orderBy: { achievedAt: 'asc' },
      }),
    ]);

    const totalDonations = aggregate._count.id;
    const totalUnitsDonated = aggregate._sum.unitsDonated ?? 0;
    const nextMilestone =
      MILESTONE_DEFINITIONS.find((def) => totalDonations < def.minDonations) ??
      null;
    const eligibility = computeEligibility(donor.lastDonationDate);

    return {
      donorId: donor.id,
      bloodGroup: donor.bloodGroup,
      isAvailable: donor.isAvailable,
      lastDonationDate: donor.lastDonationDate,
      totalDonations,
      totalUnitsDonated,
      milestones,
      nextMilestone: nextMilestone
        ? {
            ...nextMilestone,
            donationsRemaining: nextMilestone.minDonations - totalDonations,
          }
        : null,
      eligibility,
    };
  }

  async sendDonationReminders(actor: AuthenticatedUser) {
    let organizationFilter: { managedByOrgId?: string } = {};
    if (actor.role === UserRole.ORGANIZATION) {
      const { organization } = await this.orgAccess.resolveForUser(
        actor.id,
        'MANAGE_DONORS',
      );
      organizationFilter = { managedByOrgId: organization.id };
    }

    const cutoff = new Date(
      Date.now() - DONATION_COOLDOWN_DAYS * 24 * 60 * 60 * 1000,
    );

    const eligibleDonors = await this.prisma.donor.findMany({
      where: {
        ...organizationFilter,
        userId: { not: null },
        isAvailable: true,
        OR: [{ lastDonationDate: null }, { lastDonationDate: { lte: cutoff } }],
      },
      select: { id: true, userId: true, fullName: true },
    });

    let sentCount = 0;
    for (const donor of eligibleDonors) {
      if (!donor.userId) continue;
      const notification = await this.notifications.notifyUser({
        userId: donor.userId,
        type: NotificationType.DONATION_REMINDER,
        title: 'You are eligible to donate blood',
        message:
          'Your donation cooldown period has passed. Consider donating blood or joining a nearby camp!',
        referenceId: donor.id,
      });
      if (notification) {
        sentCount += 1;
      }
    }

    return { checkedCount: eligibleDonors.length, sentCount };
  }
}
