import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { calculateDistanceKm } from '../../common/geo/haversine.js';
import type { PaginationQuery } from '../../common/schemas/common.schemas.js';
import {
  BloodRequestStatus,
  DistributionStatus,
  DonorResponseStatus,
  NotificationType,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type {
  CreateRequestMessageDto,
  CreateRequestUpdateDto,
  DistributeRequestDto,
  DonorRespondDto,
  UpdateFulfilmentDto,
} from './schemas/requests.schemas.js';

@Injectable()
export class RequestsCoordinationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly orgAccess: OrganizationAccessService,
  ) {}

  async distributeRequest(
    requestId: string,
    dto: DistributeRequestDto = { notifyDonors: true, radiusKm: 25 },
  ) {
    const request = await this.prisma.bloodRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        bloodGroup: true,
        unitsRequired: true,
        urgency: true,
        city: true,
        state: true,
        latitude: true,
        longitude: true,
        targetOrganizationId: true,
        status: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Blood request not found');
    }

    if (request.status === BloodRequestStatus.CANCELLED) {
      throw new BadRequestException('Cannot distribute a cancelled request');
    }

    const orgWhere = dto.organizationIds?.length
      ? {
          id: { in: dto.organizationIds },
          verificationStatus: VerificationStatus.VERIFIED,
        }
      : {
          verificationStatus: VerificationStatus.VERIFIED,
          city: { equals: request.city, mode: 'insensitive' as const },
        };

    const candidateOrgs = await this.prisma.organization.findMany({
      where: orgWhere,
      select: {
        id: true,
        ownerId: true,
        name: true,
        latitude: true,
        longitude: true,
      },
    });

    const hasReqCoords =
      request.latitude !== null && request.longitude !== null;

    const matchedOrgs = candidateOrgs.filter((org) => {
      if (dto.organizationIds?.length) return true;
      if (org.id === request.targetOrganizationId) return true;
      if (!hasReqCoords || org.latitude === null || org.longitude === null) {
        return true;
      }
      const dist = calculateDistanceKm(
        request.latitude!,
        request.longitude!,
        org.latitude,
        org.longitude,
      );
      return dist <= dto.radiusKm;
    });

    let distributedOrgCount = 0;
    for (const org of matchedOrgs) {
      await this.prisma.bloodRequestDistribution.upsert({
        where: {
          requestId_organizationId: {
            requestId: request.id,
            organizationId: org.id,
          },
        },
        create: {
          requestId: request.id,
          organizationId: org.id,
          status: DistributionStatus.NOTIFIED,
        },
        update: {},
      });
      distributedOrgCount += 1;

      await this.notifications.notifyUser({
        userId: org.ownerId,
        type: NotificationType.DONOR_REQUEST_ALERT,
        title: `${request.urgency} blood request (${request.bloodGroup})`,
        message: `${request.unitsRequired} unit(s) needed in ${request.city}, ${request.state}.`,
        referenceId: request.id,
      });
    }

    let notifiedDonorCount = 0;
    if (dto.notifyDonors) {
      const candidateDonors = await this.prisma.donor.findMany({
        where: {
          bloodGroup: request.bloodGroup,
          isAvailable: true,
          ...(hasReqCoords
            ? {}
            : { city: { equals: request.city, mode: 'insensitive' as const } }),
        },
        select: {
          id: true,
          userId: true,
          city: true,
          latitude: true,
          longitude: true,
        },
      });

      const matchedDonors = candidateDonors.filter((donor) => {
        if (!hasReqCoords) return true;
        if (donor.latitude !== null && donor.longitude !== null) {
          return (
            calculateDistanceKm(
              request.latitude!,
              request.longitude!,
              donor.latitude,
              donor.longitude,
            ) <= dto.radiusKm
          );
        }
        return (
          donor.city !== null &&
          donor.city.toLowerCase() === request.city.toLowerCase()
        );
      });

      for (const donor of matchedDonors) {
        await this.prisma.donorRequestResponse.upsert({
          where: {
            requestId_donorId: {
              requestId: request.id,
              donorId: donor.id,
            },
          },
          create: {
            requestId: request.id,
            donorId: donor.id,
            status: DonorResponseStatus.NOTIFIED,
          },
          update: {},
        });

        if (donor.userId) {
          const sent = await this.notifications.notifyUser({
            userId: donor.userId,
            type: NotificationType.DONOR_REQUEST_ALERT,
            title: `Urgent ${request.bloodGroup} blood needed nearby`,
            message: `${request.unitsRequired} unit(s) needed in ${request.city}. Tap to respond if you can donate.`,
            referenceId: request.id,
          });
          if (sent) {
            notifiedDonorCount += 1;
          }
        }
      }
    }

    return {
      requestId: request.id,
      distributedOrgCount,
      notifiedDonorCount,
    };
  }

  async findMatchingDonors(
    actor: AuthenticatedUser,
    requestId: string,
    radiusKm = 25,
  ) {
    if (actor.role === UserRole.ORGANIZATION) {
      await this.orgAccess.resolveForUser(actor.id, 'MANAGE_REQUESTS');
    }

    const request = await this.prisma.bloodRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        bloodGroup: true,
        city: true,
        latitude: true,
        longitude: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Blood request not found');
    }

    const donors = await this.prisma.donor.findMany({
      where: {
        bloodGroup: request.bloodGroup,
        isAvailable: true,
      },
      select: {
        id: true,
        fullName: true,
        bloodGroup: true,
        phone: true,
        city: true,
        state: true,
        latitude: true,
        longitude: true,
        lastDonationDate: true,
      },
    });

    const hasCoords =
      request.latitude !== null && request.longitude !== null;

    return donors
      .map((donor) => {
        const distanceKm =
          hasCoords && donor.latitude !== null && donor.longitude !== null
            ? calculateDistanceKm(
                request.latitude!,
                request.longitude!,
                donor.latitude,
                donor.longitude,
              )
            : null;
        return { ...donor, distanceKm };
      })
      .filter((donor) => {
        if (hasCoords && donor.distanceKm !== null) {
          return donor.distanceKm <= radiusKm;
        }
        return (
          donor.city !== null &&
          donor.city.toLowerCase() === request.city.toLowerCase()
        );
      })
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }

  async listDonorMatchedRequests(userId: string, query: PaginationQuery) {
    const donor = await this.prisma.donor.findUnique({
      where: { userId },
      select: { id: true, bloodGroup: true, city: true },
    });

    if (!donor) {
      throw new NotFoundException('Donor profile not found');
    }

    const where = {
      status: {
        in: [
          BloodRequestStatus.OPEN,
          BloodRequestStatus.ACCEPTED,
          BloodRequestStatus.PARTIALLY_FULFILLED,
        ],
      },
      OR: [
        { donorResponses: { some: { donorId: donor.id } } },
        {
          bloodGroup: donor.bloodGroup,
          ...(donor.city
            ? { city: { contains: donor.city, mode: 'insensitive' as const } }
            : {}),
        },
      ],
    };

    const [items, total] = await Promise.all([
      this.prisma.bloodRequest.findMany({
        where,
        include: {
          donorResponses: {
            where: { donorId: donor.id },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.bloodRequest.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async donorRespondToRequest(
    userId: string,
    requestId: string,
    dto: DonorRespondDto,
  ) {
    const donor = await this.prisma.donor.findUnique({
      where: { userId },
      select: { id: true, fullName: true, bloodGroup: true },
    });

    if (!donor) {
      throw new NotFoundException('Donor profile not found');
    }

    const request = await this.prisma.bloodRequest.findUnique({
      where: { id: requestId },
      select: { id: true, requesterId: true, status: true },
    });

    if (!request) {
      throw new NotFoundException('Blood request not found');
    }

    if (
      request.status === BloodRequestStatus.CANCELLED ||
      request.status === BloodRequestStatus.FULFILLED
    ) {
      throw new BadRequestException(
        `Cannot respond to request with status ${request.status}`,
      );
    }

    const response = await this.prisma.donorRequestResponse.upsert({
      where: {
        requestId_donorId: {
          requestId: request.id,
          donorId: donor.id,
        },
      },
      create: {
        requestId: request.id,
        donorId: donor.id,
        status: dto.status,
        message: dto.message,
        respondedAt: new Date(),
      },
      update: {
        status: dto.status,
        message: dto.message,
        respondedAt: new Date(),
      },
    });

    await this.notifications.notifyUser({
      userId: request.requesterId,
      type: NotificationType.DONOR_RESPONSE,
      title: `Donor ${donor.fullName} responded (${dto.status})`,
      message: dto.message
        ? `${donor.bloodGroup} donor response: ${dto.message}`
        : `${donor.bloodGroup} donor updated response to ${dto.status}.`,
      referenceId: request.id,
    });

    return response;
  }

  async listUpdates(actor: AuthenticatedUser, requestId: string) {
    await this.assertParticipantAccess(actor, requestId);

    return this.prisma.bloodRequestUpdate.findMany({
      where: { requestId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async addUpdate(
    actor: AuthenticatedUser,
    requestId: string,
    dto: CreateRequestUpdateDto,
  ) {
    const request = await this.assertParticipantAccess(actor, requestId, true);
    const user = await this.prisma.user.findUnique({
      where: { id: actor.id },
      select: { name: true },
    });

    const update = await this.prisma.bloodRequestUpdate.create({
      data: {
        requestId,
        authorId: actor.id,
        authorName: user?.name ?? actor.email ?? 'User',
        authorRole: actor.role,
        title: dto.title,
        message: dto.message,
        statusSnapshot: request.status,
      },
    });

    if (request.requesterId !== actor.id) {
      await this.notifications.notifyUser({
        userId: request.requesterId,
        type: NotificationType.REQUEST_UPDATE,
        title: `Request update: ${dto.title}`,
        message: dto.message,
        referenceId: requestId,
      });
    }

    return update;
  }

  async listMessages(actor: AuthenticatedUser, requestId: string) {
    await this.assertParticipantAccess(actor, requestId);

    return this.prisma.bloodRequestMessage.findMany({
      where: { requestId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async sendMessage(
    actor: AuthenticatedUser,
    requestId: string,
    dto: CreateRequestMessageDto,
  ) {
    const request = await this.assertParticipantAccess(actor, requestId);
    const user = await this.prisma.user.findUnique({
      where: { id: actor.id },
      select: { name: true },
    });

    const senderName = user?.name ?? actor.email ?? 'User';
    const saved = await this.prisma.bloodRequestMessage.create({
      data: {
        requestId,
        senderId: actor.id,
        senderName,
        senderRole: actor.role,
        message: dto.message,
      },
    });

    if (request.requesterId !== actor.id) {
      await this.notifications.notifyUser({
        userId: request.requesterId,
        type: NotificationType.REQUEST_MESSAGE,
        title: `New message from ${senderName}`,
        message: dto.message,
        referenceId: requestId,
      });
    }

    return saved;
  }

  async updateFulfilment(
    actor: AuthenticatedUser,
    requestId: string,
    dto: UpdateFulfilmentDto,
  ) {
    const request = await this.prisma.bloodRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        requesterId: true,
        unitsRequired: true,
        status: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Blood request not found');
    }

    if (actor.role === UserRole.USER && request.requesterId !== actor.id) {
      throw new ForbiddenException(
        'You can only update fulfilment on your own blood request',
      );
    }

    if (actor.role === UserRole.ORGANIZATION) {
      await this.orgAccess.resolveForUser(actor.id, 'MANAGE_REQUESTS');
    }

    if (request.status === BloodRequestStatus.CANCELLED) {
      throw new BadRequestException('Cannot update a cancelled request');
    }

    let nextStatus = request.status;
    if (dto.unitsFulfilled >= request.unitsRequired) {
      nextStatus = BloodRequestStatus.FULFILLED;
    } else if (dto.unitsFulfilled > 0) {
      nextStatus = BloodRequestStatus.PARTIALLY_FULFILLED;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: actor.id },
      select: { name: true },
    });

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.bloodRequest.update({
        where: { id: requestId },
        data: {
          unitsFulfilled: dto.unitsFulfilled,
          status: nextStatus,
        },
      });

      await tx.bloodRequestUpdate.create({
        data: {
          requestId,
          authorId: actor.id,
          authorName: user?.name ?? actor.email ?? 'User',
          authorRole: actor.role,
          title: 'Fulfilment progress updated',
          message:
            dto.note ??
            `${dto.unitsFulfilled} of ${request.unitsRequired} unit(s) fulfilled.`,
          statusSnapshot: nextStatus,
        },
      });

      return saved;
    });

    if (request.requesterId !== actor.id) {
      await this.notifications.notifyUser({
        userId: request.requesterId,
        type: NotificationType.REQUEST_UPDATE,
        title: 'Blood request fulfilment updated',
        message: `${dto.unitsFulfilled} of ${request.unitsRequired} unit(s) fulfilled.`,
        referenceId: requestId,
      });
    }

    return updated;
  }

  async getShareableRequest(shareCode: string) {
    const request = await this.prisma.bloodRequest.findUnique({
      where: { shareCode },
      select: {
        id: true,
        shareCode: true,
        patientName: true,
        bloodGroup: true,
        unitsRequired: true,
        unitsFulfilled: true,
        urgency: true,
        status: true,
        hospitalName: true,
        address: true,
        city: true,
        state: true,
        contactPhone: true,
        neededBy: true,
        createdAt: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Shareable blood request not found');
    }

    return request;
  }

  private async assertParticipantAccess(
    actor: AuthenticatedUser,
    requestId: string,
    requireWritePrivilege = false,
  ) {
    const request = await this.prisma.bloodRequest.findUnique({
      where: { id: requestId },
      select: { id: true, requesterId: true, status: true },
    });

    if (!request) {
      throw new NotFoundException('Blood request not found');
    }

    if (actor.role === UserRole.ADMIN) {
      return request;
    }

    if (actor.role === UserRole.ORGANIZATION) {
      await this.orgAccess.resolveForUser(actor.id, 'MANAGE_REQUESTS');
      return request;
    }

    if (request.requesterId === actor.id) {
      return request;
    }

    if (!requireWritePrivilege) {
      const donor = await this.prisma.donor.findUnique({
        where: { userId: actor.id },
        select: { id: true },
      });
      if (donor) {
        const response = await this.prisma.donorRequestResponse.findUnique({
          where: { requestId_donorId: { requestId, donorId: donor.id } },
          select: { id: true },
        });
        if (response) {
          return request;
        }
      }
    }

    throw new ForbiddenException(
      'You do not have access to this blood request',
    );
  }
}
