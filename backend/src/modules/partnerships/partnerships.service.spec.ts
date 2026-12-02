import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  CollaborationStatus,
  CollaborationType,
  ExternalSourceType,
  PartnershipStatus,
  PartnershipType,
} from '../../generated/prisma/client.js';
import { PartnershipsService } from './partnerships.service.js';

function createMocks() {
  const prisma = {
    organization: { findFirst: vi.fn() },
    organizationPartnership: {
      findFirst: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    collaborationRequest: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    externalAvailabilitySource: {
      findMany: vi.fn(),
      create: vi.fn(),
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
        ownerId: 'user-1',
      },
      staffRole: 'OWNER',
      permissions: ['MANAGE_ORGANIZATION', 'MANAGE_REQUESTS', 'VIEW_REPORTS'],
    }),
  };
  const notifications = {
    notifyUser: vi.fn().mockResolvedValue({ id: 'notif-1' }),
  };

  return {
    prisma,
    orgAccess,
    notifications,
    service: new PartnershipsService(
      prisma as never,
      orgAccess as never,
      notifications as never,
    ),
  };
}

describe('PartnershipsService', () => {
  it('prevents self-partnership', async () => {
    const { service } = createMocks();
    await expect(
      service.proposePartnership('user-1', {
        receiverOrgId: 'org-1',
        type: PartnershipType.BLOOD_TRANSFER,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects duplicate active/pending partnership', async () => {
    const { prisma, service } = createMocks();
    prisma.organization.findFirst.mockResolvedValue({
      id: 'org-2',
      name: 'City Hospital',
      ownerId: 'user-2',
    });
    prisma.organizationPartnership.findFirst.mockResolvedValue({ id: 'p-1' });

    await expect(
      service.proposePartnership('user-1', {
        receiverOrgId: 'org-2',
        type: PartnershipType.HOSPITAL_NETWORK,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('creates partnership and notifies receiver owner', async () => {
    const { prisma, notifications, service } = createMocks();
    prisma.organization.findFirst.mockResolvedValue({
      id: 'org-2',
      name: 'City Hospital',
      ownerId: 'user-2',
    });
    prisma.organizationPartnership.findFirst.mockResolvedValue(null);
    prisma.organizationPartnership.create.mockResolvedValue({
      id: 'p-1',
      initiatorOrgId: 'org-1',
      receiverOrgId: 'org-2',
      type: PartnershipType.HOSPITAL_NETWORK,
      status: PartnershipStatus.PENDING,
    });

    const created = await service.proposePartnership('user-1', {
      receiverOrgId: 'org-2',
      type: PartnershipType.HOSPITAL_NETWORK,
    });

    expect(created.id).toBe('p-1');
    expect(notifications.notifyUser).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user-2', referenceId: 'p-1' }),
    );
  });

  it('blocks initiator from accepting own partnership proposal', async () => {
    const { prisma, service } = createMocks();
    prisma.organizationPartnership.findUnique.mockResolvedValue({
      id: 'p-1',
      initiatorOrgId: 'org-1',
      receiverOrgId: 'org-2',
      notes: null,
      initiatorOrg: { id: 'org-1', name: 'RedHope Pune', ownerId: 'user-1' },
      receiverOrg: { id: 'org-2', name: 'City Hospital', ownerId: 'user-2' },
    });

    await expect(
      service.respondToPartnership('user-1', 'p-1', {
        status: PartnershipStatus.ACTIVE,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('creates collaboration request and notifies target org', async () => {
    const { prisma, notifications, service } = createMocks();
    prisma.organization.findFirst.mockResolvedValue({
      id: 'org-2',
      name: 'City Hospital',
      ownerId: 'user-2',
    });
    prisma.collaborationRequest.create.mockResolvedValue({
      id: 'col-1',
      status: CollaborationStatus.PENDING,
    });

    const result = await service.createCollaboration('user-1', {
      receiverOrgId: 'org-2',
      type: CollaborationType.EMERGENCY_BACKUP,
      title: 'Need 4 units O-NEG',
      message: 'Urgent trauma case',
    });

    expect(result.id).toBe('col-1');
    expect(notifications.notifyUser).toHaveBeenCalledTimes(1);
  });

  it('registers and syncs external availability source', async () => {
    const { prisma, service } = createMocks();
    prisma.externalAvailabilitySource.create.mockResolvedValue({
      id: 'src-1',
      name: 'e-RaktKosh MH',
      providerType: ExternalSourceType.GOVERNMENT_PORTAL,
    });
    prisma.externalAvailabilitySource.findUnique.mockResolvedValue({
      id: 'src-1',
    });
    prisma.externalAvailabilitySource.update.mockResolvedValue({
      id: 'src-1',
      syncStatus: 'SYNCED',
    });

    const created = await service.createExternalSource('admin-1', {
      name: 'e-RaktKosh MH',
      providerType: ExternalSourceType.GOVERNMENT_PORTAL,
      region: 'Maharashtra',
    });
    expect(created.id).toBe('src-1');

    const synced = await service.syncExternalSource('src-1', {
      snapshotJson: { totalUnits: 120 },
      syncStatus: 'SYNCED',
    });
    expect(synced.syncStatus).toBe('SYNCED');
  });
});
