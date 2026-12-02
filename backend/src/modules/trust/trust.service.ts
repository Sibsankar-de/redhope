import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import {
  FeedbackStatus,
  ReportTargetType,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { classifyFreshness } from '../analytics/analytics.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type {
  CreateAbuseReportDto,
  CreateFeedbackDto,
  ListAbuseReportsQuery,
  ListFeedbackQuery,
  ResolveAbuseReportDto,
  UpdateFeedbackStatusDto,
  UpdateOrganizationTierDto,
  VerifyRequestDto,
} from './schemas/trust.schemas.js';

@Injectable()
export class TrustService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgAccess: OrganizationAccessService,
  ) {}

  async createAbuseReport(reporterId: string, dto: CreateAbuseReportDto) {
    if (dto.targetType === ReportTargetType.BLOOD_REQUEST) {
      const req = await this.prisma.bloodRequest.findUnique({
        where: { id: dto.targetId },
        select: { id: true },
      });
      if (!req) {
        throw new NotFoundException('Blood request not found');
      }
    } else {
      const org = await this.prisma.organization.findUnique({
        where: { id: dto.targetId },
        select: { id: true },
      });
      if (!org) {
        throw new NotFoundException('Organization not found');
      }
    }

    return this.prisma.abuseReport.create({
      data: {
        reporterId,
        targetType: dto.targetType,
        targetId: dto.targetId,
        reason: dto.reason,
        details: dto.details,
      },
    });
  }

  listAbuseReports(query: ListAbuseReportsQuery) {
    return this.prisma.abuseReport.findMany({
      where: {
        ...(query.status ? { status: query.status } : {}),
        ...(query.targetType ? { targetType: query.targetType } : {}),
      },
      include: {
        reporter: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async resolveAbuseReport(
    adminId: string,
    reportId: string,
    dto: ResolveAbuseReportDto,
  ) {
    const report = await this.prisma.abuseReport.findUnique({
      where: { id: reportId },
    });
    if (!report) {
      throw new NotFoundException('Abuse report not found');
    }

    if (
      dto.flagTarget &&
      report.targetType === ReportTargetType.BLOOD_REQUEST
    ) {
      await this.prisma.bloodRequest.updateMany({
        where: { id: report.targetId },
        data: { isFlagged: true },
      });
    }

    return this.prisma.abuseReport.update({
      where: { id: reportId },
      data: {
        status: dto.status,
        resolutionNote: dto.resolutionNote,
        resolvedById: adminId,
        resolvedAt: new Date(),
      },
    });
  }

  async verifyBloodRequest(
    actor: AuthenticatedUser,
    requestId: string,
    dto: VerifyRequestDto,
  ) {
    let verifiedByOrgId: string | null = null;
    if (actor.role === UserRole.ORGANIZATION) {
      const { organization } = await this.orgAccess.resolveForUser(
        actor.id,
        'MANAGE_REQUESTS',
      );
      verifiedByOrgId = organization.id;
    }

    const request = await this.prisma.bloodRequest.findUnique({
      where: { id: requestId },
      select: { id: true },
    });
    if (!request) {
      throw new NotFoundException('Blood request not found');
    }

    return this.prisma.bloodRequest.update({
      where: { id: requestId },
      data: {
        isVerifiedRequest: dto.verified,
        verifiedByOrgId: dto.verified ? verifiedByOrgId : null,
        verifiedAt: dto.verified ? new Date() : null,
      },
      select: {
        id: true,
        isVerifiedRequest: true,
        verifiedByOrgId: true,
        verifiedAt: true,
        isFlagged: true,
      },
    });
  }

  async getOrganizationFreshness(organizationId: string) {
    const org = await this.prisma.organization.findFirst({
      where: {
        id: organizationId,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      select: {
        id: true,
        name: true,
        verificationTier: true,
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
    if (!org) {
      throw new NotFoundException('Verified organization not found');
    }

    return this.buildFreshnessSummary(org);
  }

  async getMyOrganizationFreshness(actorId: string) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );
    const org = await this.prisma.organization.findUnique({
      where: { id: organization.id },
      select: {
        id: true,
        name: true,
        verificationTier: true,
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
    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    return this.buildFreshnessSummary(org);
  }

  private buildFreshnessSummary(org: {
    id: string;
    name: string;
    verificationTier: string;
    inventories: Array<{
      bloodGroup: string;
      unitsAvailable: number;
      status: string;
      updatedAt: Date;
    }>;
  }) {
    const now = new Date();
    const latestUpdate = org.inventories.reduce<Date | null>(
      (latest, inv) => (!latest || inv.updatedAt > latest ? inv.updatedAt : latest),
      null,
    );
    const overall = classifyFreshness(latestUpdate, now);

    return {
      organizationId: org.id,
      organizationName: org.name,
      verificationTier: org.verificationTier,
      overallFreshness: overall.level,
      lastUpdatedAt: latestUpdate,
      ageHours: overall.ageHours,
      byBloodGroup: org.inventories.map((inv) => {
        const item = classifyFreshness(inv.updatedAt, now);
        return {
          bloodGroup: inv.bloodGroup,
          unitsAvailable: inv.unitsAvailable,
          status: inv.status,
          freshnessLevel: item.level,
          ageHours: item.ageHours,
          updatedAt: inv.updatedAt,
        };
      }),
    };
  }

  async createFeedback(userId: string, dto: CreateFeedbackDto) {
    if (dto.organizationId) {
      const org = await this.prisma.organization.findUnique({
        where: { id: dto.organizationId },
        select: { id: true },
      });
      if (!org) {
        throw new NotFoundException('Organization not found');
      }
    }

    return this.prisma.communityFeedback.create({
      data: {
        userId,
        organizationId: dto.organizationId,
        category: dto.category,
        referenceId: dto.referenceId,
        rating: dto.rating,
        comment: dto.comment,
      },
    });
  }

  async listPublishedFeedback(query: ListFeedbackQuery) {
    const items = await this.prisma.communityFeedback.findMany({
      where: {
        status: FeedbackStatus.PUBLISHED,
        ...(query.organizationId
          ? { organizationId: query.organizationId }
          : {}),
        ...(query.category ? { category: query.category } : {}),
      },
      include: {
        user: { select: { id: true, name: true } },
        organization: { select: { id: true, name: true } },
      },
      take: query.limit,
      orderBy: { createdAt: 'desc' },
    });

    const averageRating =
      items.length > 0
        ? Math.round(
            (items.reduce((sum, i) => sum + i.rating, 0) / items.length) * 10,
          ) / 10
        : null;

    return {
      items,
      total: items.length,
      averageRating,
    };
  }

  async updateFeedbackStatus(id: string, dto: UpdateFeedbackStatusDto) {
    const existing = await this.prisma.communityFeedback.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Feedback entry not found');
    }

    return this.prisma.communityFeedback.update({
      where: { id },
      data: { status: dto.status },
    });
  }

  async updateOrganizationTier(id: string, dto: UpdateOrganizationTierDto) {
    const org = await this.prisma.organization.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    return this.prisma.organization.update({
      where: { id },
      data: {
        verificationTier: dto.verificationTier,
        ...(dto.verificationNotes !== undefined
          ? { verificationNotes: dto.verificationNotes }
          : {}),
      },
      select: {
        id: true,
        name: true,
        verificationStatus: true,
        verificationTier: true,
        verificationNotes: true,
      },
    });
  }
}
