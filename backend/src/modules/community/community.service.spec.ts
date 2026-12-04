import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  BloodGroup,
  UserRole,
  VolunteerStatus,
} from '../../generated/prisma/client.js';
import { CommunityService } from './community.service.js';

function createMocks() {
  const prisma = {
    user: { findUnique: vi.fn() },
    campaign: { findMany: vi.fn() },
    organization: { findFirst: vi.fn(), findMany: vi.fn() },
    volunteerParticipation: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    donor: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    donationCamp: { findMany: vi.fn() },
  };
  const orgAccess = {
    resolveForUser: vi.fn().mockResolvedValue({
      organization: {
        id: 'org-1',
        name: 'Rural Hope NGO',
        verificationStatus: 'VERIFIED',
        city: 'Nashik',
        state: 'MH',
        ownerId: 'user-org',
      },
      staffRole: 'OWNER',
      permissions: ['MANAGE_CAMPS', 'MANAGE_DONORS'],
    }),
  };

  return {
    prisma,
    orgAccess,
    service: new CommunityService(prisma as never, orgAccess as never),
  };
}

describe('CommunityService', () => {
  it('returns supported regional languages', () => {
    const { service } = createMocks();
    const result = service.getSupportedLanguages();
    expect(result.languages.length).toBeGreaterThanOrEqual(10);
    expect(result.languages.some((l) => l.code === 'hi')).toBe(true);
  });

  it('scores personalized campaigns by blood group, city, language, and rural outreach', async () => {
    const { prisma, service } = createMocks();
    prisma.user.findUnique.mockResolvedValue({
      city: 'Pune',
      state: 'MH',
      preferredLanguage: 'mr',
      donorProfile: { bloodGroup: BloodGroup.O_NEG },
      campaignParticipations: [{ campaignId: 'camp-1' }],
    });
    prisma.campaign.findMany.mockResolvedValue([
      {
        id: 'camp-2',
        title: 'Generic Drive',
        targetBloodGroup: BloodGroup.A_POS,
        city: 'Delhi',
        state: 'DL',
        supportedLanguages: ['en'],
        isRuralOutreach: false,
        organization: { id: 'o1', name: 'Org 1', city: 'Delhi' },
        _count: { participants: 2 },
      },
      {
        id: 'camp-1',
        title: 'Pune Rural O-NEG Drive',
        targetBloodGroup: BloodGroup.O_NEG,
        city: 'Pune',
        state: 'MH',
        supportedLanguages: ['en', 'mr'],
        isRuralOutreach: true,
        organization: { id: 'o2', name: 'Org 2', city: 'Pune' },
        _count: { participants: 10 },
      },
    ]);

    const res = await service.getPersonalizedCampaigns('user-1');
    expect(res.items[0].id).toBe('camp-1');
    expect(res.items[0].relevanceScore).toBe(75);
    expect(res.items[0].alreadyJoined).toBe(true);
  });

  it('prevents org from updating another organization volunteer', async () => {
    const { prisma, service } = createMocks();
    prisma.volunteerParticipation.findUnique.mockResolvedValue({
      id: 'vol-1',
      organizationId: 'org-other',
    });

    await expect(
      service.updateVolunteerStatus('user-org', 'vol-1', {
        status: VolunteerStatus.APPROVED,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('verifies a donor as an organization', async () => {
    const { prisma, service } = createMocks();
    prisma.donor.findUnique.mockResolvedValue({ id: 'donor-1' });
    prisma.donor.update.mockResolvedValue({
      id: 'donor-1',
      fullName: 'Asha Patil',
      bloodGroup: BloodGroup.B_POS,
      isVerifiedDonor: true,
      verifiedByOrgId: 'org-1',
      verifiedAt: new Date(),
    });

    const res = await service.verifyDonor(
      { id: 'user-org', email: 'org@test.com', role: UserRole.ORGANIZATION },
      'donor-1',
      { verified: true },
    );

    expect(res.isVerifiedDonor).toBe(true);
    expect(res.verifiedByOrgId).toBe('org-1');
  });

  it('allows a user to withdraw their own volunteer participation', async () => {
    const { prisma, service } = createMocks();
    prisma.volunteerParticipation.findUnique.mockResolvedValue({
      id: 'vol-1',
      userId: 'user-1',
    });
    prisma.volunteerParticipation.delete = vi.fn().mockResolvedValue({ id: 'vol-1' });

    const res = await service.withdrawVolunteer('user-1', 'vol-1');
    expect(res).toEqual({ withdrawn: true, id: 'vol-1' });
    expect(prisma.volunteerParticipation.delete).toHaveBeenCalledWith({
      where: { id: 'vol-1' },
    });
  });

  it('prevents withdrawing another user volunteer participation', async () => {
    const { prisma, service } = createMocks();
    prisma.volunteerParticipation.findUnique.mockResolvedValue({
      id: 'vol-1',
      userId: 'user-other',
    });

    await expect(
      service.withdrawVolunteer('user-1', 'vol-1'),
    ).rejects.toThrow(ForbiddenException);
  });
});
