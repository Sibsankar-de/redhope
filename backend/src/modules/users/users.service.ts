import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { UpdateProfileDto } from './schemas/users.schemas.js';
import {
  calculateUserRewards,
  POINT_WEIGHTS,
  type UserStatsInput,
} from './user-rewards.js';

const USER_PROFILE_SELECT = {
  id: true,
  email: true,
  name: true,
  phone: true,
  age: true,
  gender: true,
  role: true,
  isActive: true,
  city: true,
  district: true,
  state: true,
  pincode: true,
  address: true,
  latitude: true,
  longitude: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface UserActivityItem {
  id: string;
  type: 'DONATION' | 'REQUEST' | 'RESPONSE' | 'CAMP' | 'CAMPAIGN';
  title: string;
  subtitle: string;
  pointsEarned: number;
  occurredAt: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_PROFILE_SELECT,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: USER_PROFILE_SELECT,
    });
  }

  async getProfileSummary(userId: string) {
    const user = await this.getProfile(userId);
    const donor = await this.prisma.donor.findUnique({
      where: { userId },
      select: { id: true },
    });

    const [
      donations,
      requests,
      donorResponses,
      campRegistrations,
      campaignParticipants,
      volunteerAggregate,
      feedbackCount,
    ] = await Promise.all([
      donor
        ? this.prisma.donationRecord.findMany({
            where: { donorId: donor.id },
            orderBy: { donationDate: 'desc' },
            select: {
              id: true,
              bloodGroup: true,
              unitsDonated: true,
              donationDate: true,
              organization: { select: { name: true } },
            },
          })
        : Promise.resolve([]),
      this.prisma.bloodRequest.findMany({
        where: { requesterId: userId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          patientName: true,
          bloodGroup: true,
          unitsRequired: true,
          status: true,
          city: true,
          createdAt: true,
        },
      }),
      donor
        ? this.prisma.donorRequestResponse.findMany({
            where: {
              donorId: donor.id,
              status: { in: ['ACCEPTED', 'COMPLETED'] },
            },
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              status: true,
              createdAt: true,
              request: {
                select: { bloodGroup: true, city: true, patientName: true },
              },
            },
          })
        : Promise.resolve([]),
      this.prisma.campRegistration.findMany({
        where: { userId, status: { not: 'CANCELLED' } },
        orderBy: { registeredAt: 'desc' },
        select: {
          id: true,
          status: true,
          registeredAt: true,
          camp: { select: { title: true, city: true } },
        },
      }),
      this.prisma.campaignParticipant.findMany({
        where: { userId },
        orderBy: { joinedAt: 'desc' },
        select: {
          id: true,
          joinedAt: true,
          campaign: { select: { title: true, city: true } },
        },
      }),
      this.prisma.volunteerParticipation.aggregate({
        where: { userId },
        _sum: { hoursLogged: true },
      }),
      this.prisma.communityFeedback.count({
        where: { userId },
      }),
    ]);

    const unitsDonated = donations.reduce(
      (sum, item) => sum + item.unitsDonated,
      0,
    );
    const requestsFulfilled = requests.filter(
      (item) => item.status === 'FULFILLED',
    ).length;

    const stats: UserStatsInput = {
      donationsCount: donations.length,
      unitsDonated,
      requestsCreated: requests.length,
      requestsFulfilled,
      donorResponsesCount: donorResponses.length,
      campsRegistered: campRegistrations.length,
      campaignsJoined: campaignParticipants.length,
      volunteerHours: volunteerAggregate._sum.hoursLogged ?? 0,
      feedbackCount,
    };

    const rewards = calculateUserRewards(stats);

    const activities: UserActivityItem[] = [
      ...donations.slice(0, 5).map((d) => ({
        id: `donation_${d.id}`,
        type: 'DONATION' as const,
        title: `Donated ${d.unitsDonated} unit(s) (${d.bloodGroup})`,
        subtitle: d.organization?.name ?? 'Verified blood donation',
        pointsEarned: d.unitsDonated * POINT_WEIGHTS.DONATION_UNIT,
        occurredAt: d.donationDate.toISOString(),
      })),
      ...requests.slice(0, 5).map((r) => ({
        id: `request_${r.id}`,
        type: 'REQUEST' as const,
        title: `Requested ${r.unitsRequired} unit(s) ${r.bloodGroup} for ${r.patientName}`,
        subtitle: `${r.city} • ${r.status}`,
        pointsEarned: POINT_WEIGHTS.REQUEST_CREATED,
        occurredAt: r.createdAt.toISOString(),
      })),
      ...donorResponses.slice(0, 5).map((resp) => ({
        id: `response_${resp.id}`,
        type: 'RESPONSE' as const,
        title: `Responded to ${resp.request.bloodGroup} request`,
        subtitle: `${resp.request.city} • ${resp.status}`,
        pointsEarned: POINT_WEIGHTS.DONOR_RESPONSE,
        occurredAt: resp.createdAt.toISOString(),
      })),
      ...campRegistrations.slice(0, 5).map((campReg) => ({
        id: `camp_${campReg.id}`,
        type: 'CAMP' as const,
        title: `Registered for ${campReg.camp.title}`,
        subtitle: `${campReg.camp.city} • ${campReg.status}`,
        pointsEarned: POINT_WEIGHTS.CAMP_REGISTRATION,
        occurredAt: campReg.registeredAt.toISOString(),
      })),
      ...campaignParticipants.slice(0, 5).map((cp) => ({
        id: `campaign_${cp.id}`,
        type: 'CAMPAIGN' as const,
        title: `Joined ${cp.campaign.title}`,
        subtitle: cp.campaign.city ?? 'Community campaign',
        pointsEarned: POINT_WEIGHTS.CAMPAIGN_JOINED,
        occurredAt: cp.joinedAt.toISOString(),
      })),
    ]
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
      .slice(0, 10);

    return {
      user,
      stats,
      rewards,
      recentActivities: activities,
    };
  }
}
