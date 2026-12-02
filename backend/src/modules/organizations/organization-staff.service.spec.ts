import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  OrganizationStaffRole,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { OrganizationAccessService } from './organization-access.service.js';
import { OrganizationStaffService } from './organization-staff.service.js';

describe('OrganizationStaffService', () => {
  const mockOrgAccess = {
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
      permissions: ['MANAGE_STAFF'],
    }),
  } as unknown as OrganizationAccessService;

  it('prevents adding the organization owner as staff', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'owner-1',
          role: UserRole.ORGANIZATION,
        }),
      },
    } as unknown as PrismaService;

    const service = new OrganizationStaffService(prisma, mockOrgAccess);
    await expect(
      service.addStaff('owner-1', {
        email: 'owner@org.com',
        role: OrganizationStaffRole.ADMIN,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('creates a new user and staff membership when inviting by new email', async () => {
    const createUser = vi.fn().mockResolvedValue({ id: 'user-new' });
    const createStaff = vi.fn().mockResolvedValue({
      id: 'staff-1',
      organizationId: 'org-1',
      userId: 'user-new',
      role: OrganizationStaffRole.COORDINATOR,
      isActive: true,
    });

    const prisma = {
      user: { findUnique: vi.fn().mockResolvedValue(null) },
      $transaction: vi.fn(async (fn) =>
        fn({
          user: { create: createUser },
          organizationStaff: { create: createStaff },
        }),
      ),
    } as unknown as PrismaService;

    const service = new OrganizationStaffService(prisma, mockOrgAccess);
    const result = await service.addStaff('owner-1', {
      email: 'coord@org.com',
      name: 'Coordinator',
      password: 'Password123!',
      role: OrganizationStaffRole.COORDINATOR,
    });

    expect(createUser).toHaveBeenCalledTimes(1);
    expect(createStaff).toHaveBeenCalledTimes(1);
    expect(result.role).toBe(OrganizationStaffRole.COORDINATOR);
  });

  it('throws NotFoundException when updating nonexistent staff member', async () => {
    const prisma = {
      organizationStaff: { findFirst: vi.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;

    const service = new OrganizationStaffService(prisma, mockOrgAccess);
    await expect(
      service.updateStaff('owner-1', 'missing-staff', { isActive: false }),
    ).rejects.toThrow(NotFoundException);
  });
});
