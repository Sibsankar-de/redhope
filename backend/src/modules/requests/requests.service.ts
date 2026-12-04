import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { calculateDistanceKm } from '../../common/geo/haversine.js';
import {
  BloodRequestStatus,
  DistributionStatus,
  NotificationType,
  RequestUrgency,
  ResponseStatus,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import { RequestDispatchService } from './dispatch/request-dispatch.service.js';
import type {
  CreateRequestDto,
  ListMyRequestsQuery,
  ListRequestsQuery,
  RespondToRequestDto,
} from './schemas/requests.schemas.js';

const URGENCY_PRIORITY: Record<RequestUrgency, number> = {
  [RequestUrgency.CRITICAL]: 3,
  [RequestUrgency.HIGH]: 2,
  [RequestUrgency.NORMAL]: 1,
};

const ROUTING_STATUS_BY_RESPONSE: Record<RespondToRequestDto['status'], DistributionStatus> = {
  [ResponseStatus.ACCEPTED]: DistributionStatus.ACCEPTED,
  [ResponseStatus.PARTIALLY_FULFILLED]: DistributionStatus.ACCEPTED,
  [ResponseStatus.FULFILLED]: DistributionStatus.ACCEPTED,
  [ResponseStatus.REJECTED]: DistributionStatus.DECLINED,
};

const RESPONSE_INCLUDE = {
  organization: {
    select: {
      id: true,
      name: true,
      type: true,
      phone: true,
      email: true,
      city: true,
      state: true,
    },
  },
} as const;

@Injectable()
export class RequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly dispatcher: RequestDispatchService,
    @Optional() private readonly orgAccess?: OrganizationAccessService,
  ) {}

  async createRequest(requesterId: string, dto: CreateRequestDto) {
    if (dto.targetOrganizationId) {
      const targetOrg = await this.prisma.organization.findFirst({
        where: {
          id: dto.targetOrganizationId,
          verificationStatus: VerificationStatus.VERIFIED,
        },
        select: { id: true },
      });

      if (!targetOrg) {
        throw new NotFoundException('Target verified organization not found');
      }
    }

    const shareCode = randomBytes(6).toString('hex');
    const created = await this.prisma.bloodRequest.create({
      data: {
        requesterId,
        targetOrganizationId: dto.targetOrganizationId,
        patientName: dto.patientName,
        bloodGroup: dto.bloodGroup,
        unitsRequired: dto.unitsRequired,
        urgency: dto.urgency,
        status: BloodRequestStatus.OPEN,
        hospitalName: dto.hospitalName,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        latitude: dto.latitude,
        longitude: dto.longitude,
        contactPhone: dto.contactPhone,
        notes: dto.notes,
        shareCode,
        neededBy: dto.neededBy,
      },
    });

    if (this.prisma.bloodRequestUpdate) {
      await this.prisma.bloodRequestUpdate.create({
        data: {
          requestId: created.id,
          authorId: requesterId,
          authorName: dto.patientName,
          authorRole: UserRole.USER,
          title: 'Blood request created',
          message: `${dto.unitsRequired} unit(s) of ${dto.bloodGroup} requested in ${dto.city}.`,
          statusSnapshot: BloodRequestStatus.OPEN,
        },
      });
    }

    this.dispatcher.schedule(created.id);

    return created;
  }

  async listMyRequests(requesterId: string, query: ListMyRequestsQuery) {
    const where = {
      requesterId,
      ...(query.status ? { status: query.status } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.bloodRequest.findMany({
        where,
        include: {
          responses: {
            include: RESPONSE_INCLUDE,
            orderBy: { updatedAt: 'desc' },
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

  async listRequests(query: ListRequestsQuery, actor?: AuthenticatedUser) {
    const hasCoords = query.lat !== undefined && query.lng !== undefined;

    let assignedOrgId: string | undefined;
    if (query.assignedToMe && actor?.role === UserRole.ORGANIZATION) {
      const org = this.orgAccess
        ? (await this.orgAccess.resolveForUser(actor.id, 'MANAGE_REQUESTS'))
            .organization
        : await this.prisma.organization.findUnique({
            where: { ownerId: actor.id },
            select: { id: true },
          });
      if (org) {
        assignedOrgId = org.id;
      }
    }

    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
      ...(query.urgency ? { urgency: query.urgency } : {}),
      ...(query.city
        ? { city: { contains: query.city, mode: 'insensitive' as const } }
        : {}),
      ...(assignedOrgId
        ? {
            OR: [
              { targetOrganizationId: assignedOrgId },
              { distributions: { some: { organizationId: assignedOrgId } } },
            ],
          }
        : {}),
    };

    const requests = await this.prisma.bloodRequest.findMany({
      where,
      include: {
        responses: {
          include: RESPONSE_INCLUDE,
          orderBy: { updatedAt: 'desc' },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    const filtered = requests
      .map((req) => {
        const distanceKm =
          hasCoords && req.latitude !== null && req.longitude !== null
            ? calculateDistanceKm(
                query.lat!,
                query.lng!,
                req.latitude,
                req.longitude,
              )
            : null;
        return { ...req, distanceKm };
      })
      .filter((req) => {
        if (!hasCoords) {
          return true;
        }
        return req.distanceKm !== null && req.distanceKm <= query.radiusKm;
      });

    if (query.prioritize) {
      filtered.sort((a, b) => {
        const urgencyDiff =
          URGENCY_PRIORITY[b.urgency] - URGENCY_PRIORITY[a.urgency];
        if (urgencyDiff !== 0) return urgencyDiff;
        if (hasCoords) {
          return (a.distanceKm ?? 0) - (b.distanceKm ?? 0);
        }
        return b.createdAt.getTime() - a.createdAt.getTime();
      });
    } else if (hasCoords) {
      filtered.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    }

    const total = filtered.length;
    const start = (query.page - 1) * query.limit;
    const items = filtered.slice(start, start + query.limit);

    return { items, total, page: query.page, limit: query.limit };
  }

  async discoverNearbyRequests(query: ListRequestsQuery) {
    return this.listRequests({
      ...query,
      status: query.status ?? undefined,
      prioritize: query.prioritize ?? true,
    });
  }

  async getRequestById(actor: AuthenticatedUser, requestId: string) {
    const request = await this.prisma.bloodRequest.findUnique({
      where: { id: requestId },
      include: {
        responses: {
          include: RESPONSE_INCLUDE,
          orderBy: { updatedAt: 'desc' },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('Blood request not found');
    }

    if (
      actor.role === UserRole.USER &&
      request.requesterId !== actor.id &&
      !(await this.wasDonorAlerted(actor.id, request.id))
    ) {
      throw new ForbiddenException(
        'You can only view your own blood requests or ones you were alerted to',
      );
    }

    return request;
  }

  private async wasDonorAlerted(userId: string, requestId: string): Promise<boolean> {
    const alerts = await this.prisma.donorRequestResponse.count({
      where: { requestId, donor: { userId } },
    });
    return alerts > 0;
  }

  /** Returns the request only if `requesterId` created it; otherwise reports it as not found. */
  async getMyRequest(requesterId: string, requestId: string) {
    const request = await this.prisma.bloodRequest.findFirst({
      where: { id: requestId, requesterId },
      include: {
        responses: {
          include: RESPONSE_INCLUDE,
          orderBy: { updatedAt: 'desc' },
        },
      },
    });

    if (!request) {
      throw new NotFoundException('Blood request not found');
    }

    return request;
  }

  async cancelMyRequest(requesterId: string, requestId: string) {
    const existing = await this.prisma.bloodRequest.findUnique({
      where: { id: requestId },
      select: { id: true, requesterId: true, status: true },
    });

    if (!existing) {
      throw new NotFoundException('Blood request not found');
    }

    if (existing.requesterId !== requesterId) {
      throw new ForbiddenException(
        'You can only cancel your own blood requests',
      );
    }

    if (
      existing.status === BloodRequestStatus.FULFILLED ||
      existing.status === BloodRequestStatus.CANCELLED
    ) {
      throw new BadRequestException(
        `Cannot cancel request with status ${existing.status}`,
      );
    }

    return this.prisma.bloodRequest.update({
      where: { id: requestId },
      data: { status: BloodRequestStatus.CANCELLED },
    });
  }

  async respondToRequest(
    actorId: string,
    requestId: string,
    dto: RespondToRequestDto,
  ) {
    const organization = this.orgAccess
      ? (await this.orgAccess.resolveForUser(actorId, 'MANAGE_REQUESTS'))
          .organization
      : await this.prisma.organization.findUnique({
          where: { ownerId: actorId },
          select: { id: true, name: true, verificationStatus: true },
        });

    if (!organization) {
      throw new NotFoundException('Organization profile not found');
    }

    if (organization.verificationStatus !== VerificationStatus.VERIFIED) {
      throw new ForbiddenException(
        'Only verified organizations can respond to blood requests',
      );
    }

    const request = await this.prisma.bloodRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        requesterId: true,
        status: true,
        bloodGroup: true,
        unitsRequired: true,
        unitsFulfilled: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Blood request not found');
    }

    if (request.status === BloodRequestStatus.CANCELLED) {
      throw new BadRequestException('Cannot respond to a cancelled request');
    }

    const nextRequestStatus = this.deriveRequestStatus(
      request.status,
      dto.status,
    );
    const nextUnitsFulfilled =
      dto.status === ResponseStatus.FULFILLED
        ? Math.max(request.unitsFulfilled ?? 0, request.unitsRequired)
        : dto.status === ResponseStatus.PARTIALLY_FULFILLED &&
            dto.unitsOffered > 0
          ? Math.min(
              request.unitsRequired,
              (request.unitsFulfilled ?? 0) + dto.unitsOffered,
            )
          : request.unitsFulfilled;

    const response = await this.prisma.$transaction(async (tx) => {
      const savedResponse = await tx.bloodRequestResponse.upsert({
        where: {
          requestId_organizationId: {
            requestId,
            organizationId: organization.id,
          },
        },
        create: {
          requestId,
          organizationId: organization.id,
          status: dto.status,
          unitsOffered: dto.unitsOffered,
          message: dto.message,
        },
        update: {
          status: dto.status,
          unitsOffered: dto.unitsOffered,
          message: dto.message,
        },
        include: RESPONSE_INCLUDE,
      });

      await tx.bloodRequestDistribution.updateMany({
        where: { requestId, organizationId: organization.id },
        data: {
          status: ROUTING_STATUS_BY_RESPONSE[dto.status],
          respondedAt: new Date(),
        },
      });

      if (
        nextRequestStatus !== request.status ||
        nextUnitsFulfilled !== request.unitsFulfilled
      ) {
        await tx.bloodRequest.update({
          where: { id: requestId },
          data: {
            status: nextRequestStatus,
            ...(nextUnitsFulfilled !== undefined
              ? { unitsFulfilled: nextUnitsFulfilled }
              : {}),
          },
        });
      }

      if (tx.bloodRequestUpdate) {
        await tx.bloodRequestUpdate.create({
          data: {
            requestId,
            authorId: actorId,
            authorName: organization.name,
            authorRole: UserRole.ORGANIZATION,
            title: `${organization.name} responded (${dto.status})`,
            message:
              dto.message ??
              `${dto.unitsOffered} unit(s) offered by ${organization.name}.`,
            statusSnapshot: nextRequestStatus,
          },
        });
      }

      return savedResponse;
    });

    await this.notifications.notifyUser({
      userId: request.requesterId,
      type: NotificationType.REQUEST_RESPONSE,
      title: `${organization.name} responded to your blood request`,
      message: dto.message
        ? `Status: ${dto.status} (${dto.unitsOffered} units). ${dto.message}`
        : `Status: ${dto.status} (${dto.unitsOffered} units offered).`,
      referenceId: request.id,
    });

    return response;
  }

  private deriveRequestStatus(
    current: BloodRequestStatus,
    responseStatus: ResponseStatus,
  ): BloodRequestStatus {
    if (responseStatus === ResponseStatus.FULFILLED) {
      return BloodRequestStatus.FULFILLED;
    }
    if (
      responseStatus === ResponseStatus.PARTIALLY_FULFILLED &&
      current !== BloodRequestStatus.FULFILLED
    ) {
      return BloodRequestStatus.PARTIALLY_FULFILLED;
    }
    if (
      responseStatus === ResponseStatus.ACCEPTED &&
      current === BloodRequestStatus.OPEN
    ) {
      return BloodRequestStatus.ACCEPTED;
    }
    return current;
  }
}
