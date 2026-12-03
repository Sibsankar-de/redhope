import { describe, expect, it, vi } from 'vitest';
import { calculateUserRewards } from './user-rewards.js';
import { UsersService } from './users.service.js';

describe('UsersService & calculateUserRewards', () => {
  it('calculates points, tier progression, and breakdown accurately', () => {
    const rewards = calculateUserRewards({
      donationsCount: 2,
      unitsDonated: 2,
      requestsCreated: 1,
      requestsFulfilled: 1,
      donorResponsesCount: 2,
      campsRegistered: 1,
      campaignsJoined: 1,
      volunteerHours: 2,
      feedbackCount: 1,
    });

    // 2*100 + 2*40 + 1*25 + 1*20 + 2*15 + 1*10 + 1*10 = 375
    expect(rewards.totalPoints).toBe(375);
    expect(rewards.tier).toBe('Silver Lifesaver');
    expect(rewards.nextTier).toBe('Gold Guardian');
    expect(rewards.nextTierPoints).toBe(700);
    expect(rewards.pointsToNextTier).toBe(325);
    expect(rewards.breakdown.length).toBe(7);
  });

  it('aggregates user profile summary and recent activities from prisma', async () => {
    const now = new Date('2026-12-01T10:00:00.000Z');
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'u1',
          email: 'aarav@example.org',
          name: 'Aarav Sharma',
          phone: '+91 98765 43210',
          role: 'USER',
          isActive: true,
          city: 'Bengaluru',
          state: 'Karnataka',
          address: 'MG Road',
          latitude: null,
          longitude: null,
          createdAt: now,
          updatedAt: now,
        }),
      },
      donor: {
        findUnique: vi.fn().mockResolvedValue({ id: 'd1' }),
      },
      donationRecord: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'don1',
            bloodGroup: 'O_POSITIVE',
            unitsDonated: 1,
            donationDate: now,
            organization: { name: 'Central Blood Bank' },
          },
        ]),
      },
      bloodRequest: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'req1',
            patientName: 'Vikram',
            bloodGroup: 'O_POSITIVE',
            unitsRequired: 2,
            status: 'FULFILLED',
            city: 'Bengaluru',
            createdAt: now,
          },
        ]),
      },
      donorRequestResponse: {
        findMany: vi.fn().mockResolvedValue([]),
      },
      campRegistration: {
        findMany: vi.fn().mockResolvedValue([]),
      },
      campaignParticipant: {
        findMany: vi.fn().mockResolvedValue([]),
      },
      volunteerParticipation: {
        aggregate: vi.fn().mockResolvedValue({ _sum: { hoursLogged: 3 } }),
      },
      communityFeedback: {
        count: vi.fn().mockResolvedValue(1),
      },
    };

    const service = new UsersService(prisma as never);
    const summary = await service.getProfileSummary('u1');

    expect(summary.user.name).toBe('Aarav Sharma');
    expect(summary.stats.donationsCount).toBe(1);
    expect(summary.stats.unitsDonated).toBe(1);
    expect(summary.stats.requestsCreated).toBe(1);
    expect(summary.stats.requestsFulfilled).toBe(1);
    expect(summary.rewards.totalPoints).toBe(165); // 100 + 10 + 45 + 10
    expect(summary.rewards.tier).toBe('Bronze Helper');
    expect(summary.recentActivities.length).toBe(2);
  });
});
