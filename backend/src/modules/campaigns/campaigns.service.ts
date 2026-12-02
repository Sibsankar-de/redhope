import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import {
  CampaignStatus,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type {
  CreateCampaignDto,
  ListCampaignsQuery,
  UpdateCampaignDto,
} from './schemas/campaigns.schemas.js';

@Injectable()
export class CampaignsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgAccess: OrganizationAccessService,
  ) {}

  async createCampaign(actorId: string, dto: CreateCampaignDto) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_CAMPAIGNS',
    );

    if (organization.verificationStatus !== VerificationStatus.VERIFIED) {
      throw new ForbiddenException(
        'Only verified organizations can create campaigns',
      );
    }

    return this.prisma.campaign.create({
      data: {
        organizationId: organization.id,
        title: dto.title,
        description: dto.description,
        goalUnits: dto.goalUnits,
        targetBloodGroup: dto.targetBloodGroup,
        city: dto.city ?? organization.city,
        state: dto.state ?? organization.state,
        startDate: dto.startDate,
        endDate: dto.endDate,
        status: dto.status,
        createdById: actorId,
      },
    });
  }

  async updateCampaign(
    actor: AuthenticatedUser,
    campaignId: string,
    dto: UpdateCampaignDto,
  ) {
    const existing = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { id: true, organizationId: true },
    });

    if (!existing) {
      throw new NotFoundException('Campaign not found');
    }

    if (actor.role === UserRole.ORGANIZATION) {
      const { organization } = await this.orgAccess.resolveForUser(
        actor.id,
        'MANAGE_CAMPAIGNS',
      );
      if (existing.organizationId !== organization.id) {
        throw new ForbiddenException(
          'You can only update campaigns belonging to your organization',
        );
      }
    }

    return this.prisma.campaign.update({
      where: { id: existing.id },
      data: dto,
    });
  }

  async listCampaigns(query: ListCampaignsQuery) {
    const where = {
      status: query.status ?? {
        in: [CampaignStatus.ACTIVE, CampaignStatus.COMPLETED],
      },
      ...(query.organizationId
        ? { organizationId: query.organizationId }
        : {}),
      ...(query.targetBloodGroup
        ? { targetBloodGroup: query.targetBloodGroup }
        : {}),
      ...(query.city
        ? { city: { contains: query.city, mode: 'insensitive' as const } }
        : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' as const } },
              {
                description: {
                  contains: query.q,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.campaign.findMany({
        where,
        include: {
          organization: {
            select: { id: true, name: true, type: true, city: true },
          },
          _count: {
            select: { participants: true },
          },
        },
        orderBy: { startDate: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.campaign.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async getCampaignById(campaignId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            type: true,
            phone: true,
            email: true,
            city: true,
            state: true,
          },
        },
        _count: {
          select: { participants: true },
        },
      },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    return campaign;
  }

  async joinCampaign(userId: string, campaignId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { id: true, status: true },
    });

    if (!campaign) {
      throw new NotFoundException('Campaign not found');
    }

    if (campaign.status !== CampaignStatus.ACTIVE) {
      throw new BadRequestException('Can only join an active campaign');
    }

    const existing = await this.prisma.campaignParticipant.findUnique({
      where: { campaignId_userId: { campaignId, userId } },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Already joined this campaign');
    }

    return this.prisma.campaignParticipant.create({
      data: { campaignId, userId },
    });
  }
}
