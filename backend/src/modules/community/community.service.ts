import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import {
  CampStatus,
  CampaignStatus,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type {
  ApplyVolunteerDto,
  OutreachQuery,
  RecognizedDonorsQuery,
  UpdateVolunteerStatusDto,
  VerifyDonorDto,
} from './schemas/community.schemas.js';

export const SUPPORTED_REGIONAL_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া' },
] as const;

@Injectable()
export class CommunityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgAccess: OrganizationAccessService,
  ) {}

  getSupportedLanguages() {
    return { languages: SUPPORTED_REGIONAL_LANGUAGES };
  }

  async getPersonalizedCampaigns(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        city: true,
        state: true,
        preferredLanguage: true,
        donorProfile: { select: { bloodGroup: true } },
        campaignParticipations: { select: { campaignId: true } },
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const joinedIds = new Set(
      user.campaignParticipations.map((p) => p.campaignId),
    );
    const campaigns = await this.prisma.campaign.findMany({
      where: {
        status: CampaignStatus.ACTIVE,
        endDate: { gte: new Date() },
      },
      include: {
        organization: { select: { id: true, name: true, city: true } },
        _count: { select: { participants: true } },
      },
    });

    const scored = campaigns.map((campaign) => {
      let relevanceScore = 0;
      const reasons: string[] = [];

      if (
        user.donorProfile?.bloodGroup &&
        campaign.targetBloodGroup === user.donorProfile.bloodGroup
      ) {
        relevanceScore += 30;
        reasons.push('Matches your blood group');
      }
      if (
        user.city &&
        campaign.city &&
        campaign.city.toLowerCase() === user.city.toLowerCase()
      ) {
        relevanceScore += 25;
        reasons.push(`In your city (${campaign.city})`);
      } else if (
        user.state &&
        campaign.state &&
        campaign.state.toLowerCase() === user.state.toLowerCase()
      ) {
        relevanceScore += 15;
        reasons.push(`In your state (${campaign.state})`);
      }
      if (campaign.supportedLanguages.includes(user.preferredLanguage)) {
        relevanceScore += 10;
        reasons.push('Available in your preferred language');
      }
      if (campaign.isRuralOutreach) {
        relevanceScore += 10;
        reasons.push('Rural & underserved outreach initiative');
      }

      return {
        ...campaign,
        alreadyJoined: joinedIds.has(campaign.id),
        relevanceScore,
        matchReasons: reasons,
      };
    });

    scored.sort((a, b) => b.relevanceScore - a.relevanceScore);
    return { items: scored.slice(0, 15) };
  }

  async applyVolunteer(userId: string, dto: ApplyVolunteerDto) {
    if (dto.organizationId) {
      const org = await this.prisma.organization.findFirst({
        where: {
          id: dto.organizationId,
          verificationStatus: VerificationStatus.VERIFIED,
        },
        select: { id: true },
      });
      if (!org) {
        throw new NotFoundException('Verified organization not found');
      }
    }

    return this.prisma.volunteerParticipation.create({
      data: {
        userId,
        organizationId: dto.organizationId,
        campaignId: dto.campaignId,
        campId: dto.campId,
        role: dto.role,
        availability: dto.availability,
        languages: dto.languages ?? ['en'],
        isRuralOutreach: dto.isRuralOutreach,
        notes: dto.notes,
      },
    });
  }

  listMyVolunteerParticipations(userId: string) {
    return this.prisma.volunteerParticipation.findMany({
      where: { userId },
      include: {
        organization: { select: { id: true, name: true, city: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async withdrawVolunteer(userId: string, participationId: string) {
    const existing = await this.prisma.volunteerParticipation.findUnique({
      where: { id: participationId },
      select: { id: true, userId: true },
    });
    if (!existing) {
      throw new NotFoundException('Volunteer participation not found');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenException(
        'You can only withdraw your own volunteer participation',
      );
    }

    await this.prisma.volunteerParticipation.delete({
      where: { id: participationId },
    });
    return { withdrawn: true, id: participationId };
  }

  async listOrganizationVolunteers(actorId: string) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_CAMPS',
    );
    return this.prisma.volunteerParticipation.findMany({
      where: { organizationId: organization.id },
      include: {
        user: { select: { id: true, name: true, phone: true, city: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateVolunteerStatus(
    actorId: string,
    volunteerId: string,
    dto: UpdateVolunteerStatusDto,
  ) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_CAMPS',
    );
    const record = await this.prisma.volunteerParticipation.findUnique({
      where: { id: volunteerId },
    });
    if (!record) {
      throw new NotFoundException('Volunteer application not found');
    }
    if (record.organizationId !== organization.id) {
      throw new ForbiddenException(
        'Cannot manage volunteer applications of another organization',
      );
    }

    return this.prisma.volunteerParticipation.update({
      where: { id: volunteerId },
      data: {
        status: dto.status,
        ...(dto.hoursLogged !== undefined
          ? { hoursLogged: dto.hoursLogged }
          : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
    });
  }

  async listRecognizedDonors(query: RecognizedDonorsQuery) {
    const donors = await this.prisma.donor.findMany({
      where: {
        isVerifiedDonor: true,
        ...(query.city
          ? { city: { contains: query.city, mode: 'insensitive' } }
          : {}),
        ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
      },
      select: {
        id: true,
        fullName: true,
        bloodGroup: true,
        city: true,
        state: true,
        verifiedAt: true,
        milestones: {
          select: { tier: true, title: true, achievedAt: true },
          orderBy: { achievedAt: 'desc' },
        },
        _count: { select: { donationRecords: true } },
      },
      take: query.limit,
      orderBy: { verifiedAt: 'desc' },
    });

    return {
      items: donors.map((d) => ({
        id: d.id,
        fullName: d.fullName,
        bloodGroup: d.bloodGroup,
        city: d.city,
        state: d.state,
        verifiedAt: d.verifiedAt,
        totalDonations: d._count.donationRecords,
        milestonesCount: d.milestones.length,
        latestMilestone: d.milestones[0] ?? null,
      })),
    };
  }

  async verifyDonor(
    actor: AuthenticatedUser,
    donorId: string,
    dto: VerifyDonorDto,
  ) {
    let verifiedByOrgId: string | null = null;
    if (actor.role === UserRole.ORGANIZATION) {
      const { organization } = await this.orgAccess.resolveForUser(
        actor.id,
        'MANAGE_DONORS',
      );
      verifiedByOrgId = organization.id;
    }

    const donor = await this.prisma.donor.findUnique({
      where: { id: donorId },
      select: { id: true },
    });
    if (!donor) {
      throw new NotFoundException('Donor not found');
    }

    return this.prisma.donor.update({
      where: { id: donorId },
      data: {
        isVerifiedDonor: dto.verified,
        verifiedByOrgId: dto.verified ? verifiedByOrgId : null,
        verifiedAt: dto.verified ? new Date() : null,
      },
      select: {
        id: true,
        fullName: true,
        bloodGroup: true,
        isVerifiedDonor: true,
        verifiedByOrgId: true,
        verifiedAt: true,
      },
    });
  }

  async discoverRuralOutreach(query: OutreachQuery) {
    const cityFilter = query.city
      ? { city: { contains: query.city, mode: 'insensitive' as const } }
      : {};
    const regionFilter = query.region
      ? { region: { contains: query.region, mode: 'insensitive' as const } }
      : {};
    const languageFilter = query.language
      ? { supportedLanguages: { has: query.language } }
      : {};

    const [camps, campaigns, organizations] = await Promise.all([
      this.prisma.donationCamp.findMany({
        where: {
          isRuralOutreach: true,
          status: { in: [CampStatus.UPCOMING, CampStatus.ONGOING] },
          ...cityFilter,
          ...regionFilter,
          ...languageFilter,
        },
        include: {
          organization: { select: { id: true, name: true, city: true } },
        },
        take: query.limit,
        orderBy: { startTime: 'asc' },
      }),
      this.prisma.campaign.findMany({
        where: {
          isRuralOutreach: true,
          status: CampaignStatus.ACTIVE,
          ...cityFilter,
          ...regionFilter,
          ...languageFilter,
        },
        include: {
          organization: { select: { id: true, name: true, city: true } },
        },
        take: query.limit,
        orderBy: { startDate: 'asc' },
      }),
      this.prisma.organization.findMany({
        where: {
          isRuralOutreach: true,
          verificationStatus: VerificationStatus.VERIFIED,
          ...cityFilter,
          ...languageFilter,
        },
        select: {
          id: true,
          name: true,
          type: true,
          city: true,
          state: true,
          supportedLanguages: true,
          phone: true,
        },
        take: query.limit,
      }),
    ]);

    return { camps, campaigns, organizations };
  }
}
