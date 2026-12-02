import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CollaborationStatus,
  NotificationType,
  PartnershipStatus,
  Prisma,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type {
  CreateCollaborationDto,
  CreateExternalSourceDto,
  ListCollaborationsQuery,
  ListExternalSourcesQuery,
  ListPartnershipsQuery,
  ProposePartnershipDto,
  RespondCollaborationDto,
  RespondPartnershipDto,
  SyncExternalSourceDto,
} from './schemas/partnerships.schemas.js';

@Injectable()
export class PartnershipsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgAccess: OrganizationAccessService,
    private readonly notifications: NotificationsService,
  ) {}

  async proposePartnership(actorId: string, dto: ProposePartnershipDto) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_ORGANIZATION',
    );
    if (organization.id === dto.receiverOrgId) {
      throw new BadRequestException(
        'Cannot create a partnership with your own organization',
      );
    }

    const receiver = await this.prisma.organization.findFirst({
      where: {
        id: dto.receiverOrgId,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      select: { id: true, name: true, ownerId: true },
    });
    if (!receiver) {
      throw new NotFoundException('Verified partner organization not found');
    }

    const existing = await this.prisma.organizationPartnership.findFirst({
      where: {
        type: dto.type,
        OR: [
          { initiatorOrgId: organization.id, receiverOrgId: receiver.id },
          { initiatorOrgId: receiver.id, receiverOrgId: organization.id },
        ],
        status: { in: [PartnershipStatus.PENDING, PartnershipStatus.ACTIVE] },
      },
    });
    if (existing) {
      throw new ConflictException(
        'An active or pending partnership of this type already exists',
      );
    }

    const partnership = await this.prisma.organizationPartnership.create({
      data: {
        initiatorOrgId: organization.id,
        receiverOrgId: receiver.id,
        type: dto.type,
        notes: dto.notes,
      },
      include: {
        initiatorOrg: { select: { id: true, name: true, type: true, city: true } },
        receiverOrg: { select: { id: true, name: true, type: true, city: true } },
      },
    });

    await this.notifications.notifyUser({
      userId: receiver.ownerId,
      type: NotificationType.PARTNERSHIP_UPDATE,
      title: 'New partnership proposal',
      message: `${organization.name} proposed a ${dto.type.replaceAll('_', ' ').toLowerCase()} partnership.`,
      referenceId: partnership.id,
    });

    return partnership;
  }

  async listMyPartnerships(actorId: string, query: ListPartnershipsQuery) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );

    return this.prisma.organizationPartnership.findMany({
      where: {
        OR: [
          { initiatorOrgId: organization.id },
          { receiverOrgId: organization.id },
        ],
        ...(query.status ? { status: query.status } : {}),
        ...(query.type ? { type: query.type } : {}),
      },
      include: {
        initiatorOrg: {
          select: { id: true, name: true, type: true, city: true, state: true },
        },
        receiverOrg: {
          select: { id: true, name: true, type: true, city: true, state: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async respondToPartnership(
    actorId: string,
    partnershipId: string,
    dto: RespondPartnershipDto,
  ) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_ORGANIZATION',
    );

    const partnership = await this.prisma.organizationPartnership.findUnique({
      where: { id: partnershipId },
      include: {
        initiatorOrg: { select: { id: true, name: true, ownerId: true } },
        receiverOrg: { select: { id: true, name: true, ownerId: true } },
      },
    });
    if (!partnership) {
      throw new NotFoundException('Partnership not found');
    }

    const isInitiator = partnership.initiatorOrgId === organization.id;
    const isReceiver = partnership.receiverOrgId === organization.id;
    if (!isInitiator && !isReceiver) {
      throw new ForbiddenException('Not authorized to manage this partnership');
    }

    if (
      (dto.status === PartnershipStatus.ACTIVE ||
        dto.status === PartnershipStatus.REJECTED) &&
      !isReceiver
    ) {
      throw new ForbiddenException(
        'Only the receiving organization can accept or reject a proposal',
      );
    }

    const updated = await this.prisma.organizationPartnership.update({
      where: { id: partnershipId },
      data: {
        status: dto.status,
        notes: dto.notes ?? partnership.notes,
        respondedAt: new Date(),
      },
    });

    const notifyOwnerId = isReceiver
      ? partnership.initiatorOrg.ownerId
      : partnership.receiverOrg.ownerId;
    await this.notifications.notifyUser({
      userId: notifyOwnerId,
      type: NotificationType.PARTNERSHIP_UPDATE,
      title: `Partnership ${dto.status.toLowerCase()}`,
      message: `${organization.name} marked your partnership as ${dto.status.toLowerCase()}.`,
      referenceId: updated.id,
    });

    return updated;
  }

  async createCollaboration(actorId: string, dto: CreateCollaborationDto) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_REQUESTS',
    );
    if (organization.id === dto.receiverOrgId) {
      throw new BadRequestException(
        'Cannot send a collaboration request to your own organization',
      );
    }

    const receiver = await this.prisma.organization.findFirst({
      where: {
        id: dto.receiverOrgId,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      select: { id: true, name: true, ownerId: true },
    });
    if (!receiver) {
      throw new NotFoundException('Verified target organization not found');
    }

    const collaboration = await this.prisma.collaborationRequest.create({
      data: {
        senderOrgId: organization.id,
        receiverOrgId: receiver.id,
        type: dto.type,
        bloodGroup: dto.bloodGroup,
        unitsRequested: dto.unitsRequested,
        title: dto.title,
        message: dto.message,
      },
      include: {
        senderOrg: { select: { id: true, name: true, city: true } },
        receiverOrg: { select: { id: true, name: true, city: true } },
      },
    });

    await this.notifications.notifyUser({
      userId: receiver.ownerId,
      type: NotificationType.COLLABORATION_REQUEST,
      title: `Collaboration request: ${dto.title}`,
      message: `${organization.name} sent a ${dto.type.replaceAll('_', ' ').toLowerCase()} request.`,
      referenceId: collaboration.id,
    });

    return collaboration;
  }

  async listMyCollaborations(actorId: string, query: ListCollaborationsQuery) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'VIEW_REPORTS',
    );

    const directionFilter =
      query.direction === 'incoming'
        ? { receiverOrgId: organization.id }
        : query.direction === 'outgoing'
          ? { senderOrgId: organization.id }
          : {
              OR: [
                { receiverOrgId: organization.id },
                { senderOrgId: organization.id },
              ],
            };

    return this.prisma.collaborationRequest.findMany({
      where: {
        ...directionFilter,
        ...(query.status ? { status: query.status } : {}),
      },
      include: {
        senderOrg: { select: { id: true, name: true, type: true, city: true } },
        receiverOrg: { select: { id: true, name: true, type: true, city: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async respondToCollaboration(
    actorId: string,
    collaborationId: string,
    dto: RespondCollaborationDto,
  ) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_REQUESTS',
    );

    const collaboration = await this.prisma.collaborationRequest.findUnique({
      where: { id: collaborationId },
      include: {
        senderOrg: { select: { id: true, name: true, ownerId: true } },
      },
    });
    if (!collaboration) {
      throw new NotFoundException('Collaboration request not found');
    }

    if (
      collaboration.receiverOrgId !== organization.id &&
      !(
        dto.status === CollaborationStatus.FULFILLED &&
        collaboration.senderOrgId === organization.id
      )
    ) {
      throw new ForbiddenException(
        'Not authorized to respond to this collaboration request',
      );
    }

    const updated = await this.prisma.collaborationRequest.update({
      where: { id: collaborationId },
      data: {
        status: dto.status,
        responseNote: dto.responseNote,
        respondedAt: new Date(),
      },
    });

    await this.notifications.notifyUser({
      userId: collaboration.senderOrg.ownerId,
      type: NotificationType.COLLABORATION_REQUEST,
      title: `Collaboration ${dto.status.toLowerCase()}`,
      message: `${organization.name} updated "${collaboration.title}" to ${dto.status.toLowerCase()}.`,
      referenceId: updated.id,
    });

    return updated;
  }

  listExternalSources(query: ListExternalSourcesQuery) {
    return this.prisma.externalAvailabilitySource.findMany({
      where: {
        isActive: true,
        ...(query.region
          ? { region: { contains: query.region, mode: 'insensitive' } }
          : {}),
        ...(query.providerType ? { providerType: query.providerType } : {}),
      },
      orderBy: { name: 'asc' },
    });
  }

  createExternalSource(adminId: string, dto: CreateExternalSourceDto) {
    return this.prisma.externalAvailabilitySource.create({
      data: {
        name: dto.name,
        providerType: dto.providerType,
        region: dto.region,
        endpointUrl: dto.endpointUrl,
        snapshotJson: dto.snapshotJson as Prisma.InputJsonValue | undefined,
        lastSyncedAt: dto.snapshotJson ? new Date() : null,
        syncStatus: dto.snapshotJson ? 'SYNCED' : 'IDLE',
        createdById: adminId,
      },
    });
  }

  async syncExternalSource(id: string, dto: SyncExternalSourceDto) {
    const existing = await this.prisma.externalAvailabilitySource.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('External availability source not found');
    }

    return this.prisma.externalAvailabilitySource.update({
      where: { id },
      data: {
        snapshotJson: dto.snapshotJson as Prisma.InputJsonValue,
        syncStatus: dto.syncStatus,
        lastSyncedAt: new Date(),
      },
    });
  }
}
