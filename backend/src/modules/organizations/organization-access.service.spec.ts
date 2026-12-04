import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  OrganizationStaffRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import {
  OrganizationAccessService,
  STAFF_ROLE_PERMISSIONS,
} from './organization-access.service.js';

describe('OrganizationAccessService', () => {
  it('resolves organization owner with full permissions', async () => {
    const prisma = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'org-1',
          name: 'City Blood Bank',
          verificationStatus: VerificationStatus.VERIFIED,
          city: 'Kolkata',
          state: 'WB',
          ownerId: 'user-owner',
        }),
      },
    } as unknown as PrismaService;

    const service = new OrganizationAccessService(prisma);
    const result = await service.resolveForUser('user-owner', 'MANAGE_STAFF');

    expect(result.organization.id).toBe('org-1');
    expect(result.staffRole).toBe(OrganizationStaffRole.OWNER);
    expect(result.permissions).toEqual(
      STAFF_ROLE_PERMISSIONS[OrganizationStaffRole.OWNER],
    );
  });

  it('resolves active staff member and enforces role permissions', async () => {
    const prisma = {
      organization: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
      organizationStaff: {
        findFirst: vi.fn().mockResolvedValue({
          role: OrganizationStaffRole.INVENTORY_MANAGER,
          organization: {
            id: 'org-1',
            name: 'City Blood Bank',
            verificationStatus: VerificationStatus.VERIFIED,
            city: 'Kolkata',
            state: 'WB',
            ownerId: 'user-owner',
          },
        }),
      },
    } as unknown as PrismaService;

    const service = new OrganizationAccessService(prisma);
    const allowed = await service.resolveForUser(
      'user-inv',
      'MANAGE_INVENTORY',
    );
    expect(allowed.staffRole).toBe(OrganizationStaffRole.INVENTORY_MANAGER);

    await expect(
      service.resolveForUser('user-inv', 'MANAGE_STAFF'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('throws NotFoundException when user is neither owner nor staff', async () => {
    const prisma = {
      organization: { findUnique: vi.fn().mockResolvedValue(null) },
      organizationStaff: { findFirst: vi.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;

    const service = new OrganizationAccessService(prisma);
    await expect(service.resolveForUser('unknown')).rejects.toThrow(
      NotFoundException,
    );
  });
  it('lists owners plus active staff whose role grants the permission', async () => {
    const staffFindMany = vi.fn().mockResolvedValue([
      { organizationId: 'org-1', userId: 'coordinator-1' },
      { organizationId: 'org-1', userId: 'owner-1' },
    ]);
    const prisma = {
      organization: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'org-1', ownerId: 'owner-1' },
          { id: 'org-2', ownerId: 'owner-2' },
        ]),
      },
      organizationStaff: { findMany: staffFindMany },
    } as unknown as PrismaService;

    const members = await new OrganizationAccessService(prisma).listMembersWithPermission(
      ['org-1', 'org-2', 'org-3'],
      'MANAGE_REQUESTS',
    );

    expect(Object.fromEntries(members)).toEqual({
      'org-1': ['owner-1', 'coordinator-1'],
      'org-2': ['owner-2'],
      'org-3': [],
    });
    const roles = staffFindMany.mock.calls[0]![0].where.role.in;
    expect(roles).toEqual(expect.arrayContaining(['OWNER', 'ADMIN', 'COORDINATOR']));
    expect(roles).not.toContain('STAFF');
    expect(roles).not.toContain('INVENTORY_MANAGER');
  });
});
