import { describe, expect, it, vi } from 'vitest';
import {
  BloodGroup,
  MilestoneTier,
  NotificationType,
  OrganizationStaffRole,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import type { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { DonationsService, computeEligibility } from './donations.service.js';

describe('DonationsService', () => {
  const orgAccess = {
    resolveForUser: vi.fn().mockResolvedValue({
      organization: {
        id: 'org-1',
        name: 'City Blood Bank',
        verificationStatus: VerificationStatus.VERIFIED,
        city: 'Kolkata',
        state: 'WB',
        ownerId: 'owner-1',
      },
      staffRole: OrganizationStaffRole.OWNER,
      permissions: ['MANAGE_DONATIONS'],
    }),
  } as unknown as OrganizationAccessService;

  it('records a donation, updates lastDonationDate, and awards FIRST_DROP milestone', async () => {
    const createMilestone = vi.fn().mockResolvedValue({});
    const notifyUser = vi.fn().mockResolvedValue({});
    const prisma = {
      donor: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'donor-1',
          userId: 'user-1',
          bloodGroup: BloodGroup.O_POS,
          lastDonationDate: null,
        }),
      },
      $transaction: vi.fn(async (fn) =>
        fn({
          donationRecord: {
            create: vi.fn().mockResolvedValue({
              id: 'don-1',
              donorId: 'donor-1',
              unitsDonated: 1,
            }),
            count: vi.fn().mockResolvedValue(1),
          },
          donor: { update: vi.fn().mockResolvedValue({}) },
          donorMilestone: {
            findMany: vi.fn().mockResolvedValue([]),
            create: createMilestone,
          },
        }),
      ),
    } as unknown as PrismaService;

    const notifications = { notifyUser } as unknown as NotificationsService;
    const service = new DonationsService(prisma, orgAccess, notifications);

    const result = await service.recordDonation(
      {
        id: 'owner-1',
        email: 'org@test.com',
        role: UserRole.ORGANIZATION,
        isActive: true,
      },
      { donorId: 'donor-1', unitsDonated: 1, verifiedByOrg: true },
    );

    expect(result.record.id).toBe('don-1');
    expect(result.newMilestones.map((m) => m.tier)).toContain(
      MilestoneTier.FIRST_DROP,
    );
    expect(createMilestone).toHaveBeenCalledTimes(1);
    expect(notifyUser).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        type: NotificationType.MILESTONE_EARNED,
      }),
    );
  });

  it('computes 90-day donation cooldown eligibility accurately', () => {
    const recentDate = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const ineligible = computeEligibility(recentDate);
    expect(ineligible.isEligible).toBe(false);
    expect(ineligible.daysRemaining).toBe(80);

    const oldDate = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000);
    const eligible = computeEligibility(oldDate);
    expect(eligible.isEligible).toBe(true);
    expect(eligible.daysRemaining).toBe(0);
  });

  it('allows a donor to self-log a donation via logMyDonation', async () => {
    const createRecord = vi.fn().mockResolvedValue({
      id: 'don-self-1',
      donorId: 'donor-1',
      bloodGroup: BloodGroup.O_NEG,
      unitsDonated: 1,
      verifiedByOrg: false,
      organization: null,
      camp: null,
    });
    const notifyUser = vi.fn().mockResolvedValue({});

    const prisma = {
      donor: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'donor-1',
          userId: 'user-1',
          bloodGroup: BloodGroup.O_NEG,
          lastDonationDate: null,
        }),
      },
      $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          donationRecord: {
            create: createRecord,
            count: vi.fn().mockResolvedValue(1),
          },
          donor: { update: vi.fn().mockResolvedValue({}) },
          donorMilestone: {
            findMany: vi.fn().mockResolvedValue([]),
            create: vi.fn().mockResolvedValue({}),
          },
        }),
      ),
    } as unknown as PrismaService;

    const service = new DonationsService(
      prisma,
      {} as OrganizationAccessService,
      { notifyUser } as unknown as NotificationsService,
    );

    const result = await service.logMyDonation('user-1', {
      unitsDonated: 1,
      organizationName: 'City Blood Bank',
      city: 'Bengaluru',
    });

    expect(result.record.id).toBe('don-self-1');
    expect(createRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          donorId: 'donor-1',
          verifiedByOrg: false,
          notes: 'City Blood Bank • Bengaluru',
        }),
      }),
    );
  });
});
