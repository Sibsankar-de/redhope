import { BadRequestException, ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  CampaignStatus,
  OrganizationStaffRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { CampaignsService } from './campaigns.service.js';

describe('CampaignsService', () => {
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
      permissions: ['MANAGE_CAMPAIGNS'],
    }),
  } as unknown as OrganizationAccessService;

  it('rejects joining a non-active campaign', async () => {
    const prisma = {
      campaign: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'camp-1',
          status: CampaignStatus.COMPLETED,
        }),
      },
    } as unknown as PrismaService;

    const service = new CampaignsService(prisma, orgAccess);
    await expect(service.joinCampaign('u1', 'camp-1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('prevents joining the same active campaign twice', async () => {
    const prisma = {
      campaign: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'camp-1',
          status: CampaignStatus.ACTIVE,
        }),
      },
      campaignParticipant: {
        findUnique: vi.fn().mockResolvedValue({ id: 'p1' }),
      },
    } as unknown as PrismaService;

    const service = new CampaignsService(prisma, orgAccess);
    await expect(service.joinCampaign('u1', 'camp-1')).rejects.toThrow(
      ConflictException,
    );
  });
});
