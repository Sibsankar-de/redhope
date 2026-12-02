import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  AbuseReportReason,
  FeedbackCategory,
  ReportResolutionStatus,
  ReportTargetType,
  UserRole,
  VerificationTier,
} from '../../generated/prisma/client.js';
import { TrustService } from './trust.service.js';

function createMocks() {
  const prisma = {
    bloodRequest: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    organization: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    abuseReport: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    communityFeedback: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  };
  const orgAccess = {
    resolveForUser: vi.fn().mockResolvedValue({
      organization: {
        id: 'org-1',
        name: 'RedHope Pune',
        verificationStatus: 'VERIFIED',
        city: 'Pune',
        state: 'MH',
        ownerId: 'user-org',
      },
      staffRole: 'OWNER',
      permissions: ['MANAGE_REQUESTS', 'VIEW_REPORTS'],
    }),
  };

  return {
    prisma,
    orgAccess,
    service: new TrustService(prisma as never, orgAccess as never),
  };
}

describe('TrustService', () => {
  it('throws NotFoundException when reporting missing blood request', async () => {
    const { prisma, service } = createMocks();
    prisma.bloodRequest.findUnique.mockResolvedValue(null);

    await expect(
      service.createAbuseReport('user-1', {
        targetType: ReportTargetType.BLOOD_REQUEST,
        targetId: 'req-missing',
        reason: AbuseReportReason.FAKE_REQUEST,
        details: 'Duplicate suspicious request',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('resolves abuse report and flags target blood request when requested', async () => {
    const { prisma, service } = createMocks();
    prisma.abuseReport.findUnique.mockResolvedValue({
      id: 'rep-1',
      targetType: ReportTargetType.BLOOD_REQUEST,
      targetId: 'req-1',
    });
    prisma.bloodRequest.updateMany.mockResolvedValue({ count: 1 });
    prisma.abuseReport.update.mockResolvedValue({
      id: 'rep-1',
      status: ReportResolutionStatus.RESOLVED,
    });

    const res = await service.resolveAbuseReport('admin-1', 'rep-1', {
      status: ReportResolutionStatus.RESOLVED,
      resolutionNote: 'Confirmed spam',
      flagTarget: true,
    });

    expect(prisma.bloodRequest.updateMany).toHaveBeenCalledWith({
      where: { id: 'req-1' },
      data: { isFlagged: true },
    });
    expect(res.status).toBe(ReportResolutionStatus.RESOLVED);
  });

  it('verifies blood request as organization', async () => {
    const { prisma, service } = createMocks();
    prisma.bloodRequest.findUnique.mockResolvedValue({ id: 'req-1' });
    prisma.bloodRequest.update.mockResolvedValue({
      id: 'req-1',
      isVerifiedRequest: true,
      verifiedByOrgId: 'org-1',
      verifiedAt: new Date(),
      isFlagged: false,
    });

    const res = await service.verifyBloodRequest(
      { id: 'user-org', email: 'org@test.com', role: UserRole.ORGANIZATION },
      'req-1',
      { verified: true },
    );

    expect(res.isVerifiedRequest).toBe(true);
    expect(res.verifiedByOrgId).toBe('org-1');
  });

  it('computes inventory freshness summary for verified organization', async () => {
    const { prisma, service } = createMocks();
    const now = new Date();
    prisma.organization.findFirst.mockResolvedValue({
      id: 'org-1',
      name: 'RedHope Pune',
      verificationTier: VerificationTier.LICENSE_VERIFIED,
      inventories: [
        {
          bloodGroup: 'O_POS',
          unitsAvailable: 10,
          status: 'AVAILABLE',
          updatedAt: now,
        },
      ],
    });

    const freshness = await service.getOrganizationFreshness('org-1');
    expect(freshness.overallFreshness).toBe('FRESH');
    expect(freshness.verificationTier).toBe(VerificationTier.LICENSE_VERIFIED);
    expect(freshness.byBloodGroup).toHaveLength(1);
  });

  it('lists published feedback with average rating', async () => {
    const { prisma, service } = createMocks();
    prisma.communityFeedback.findMany.mockResolvedValue([
      { id: 'f1', rating: 5, category: FeedbackCategory.ORGANIZATION },
      { id: 'f2', rating: 4, category: FeedbackCategory.ORGANIZATION },
    ]);

    const res = await service.listPublishedFeedback({ limit: 20 });
    expect(res.total).toBe(2);
    expect(res.averageRating).toBe(4.5);
  });
});
