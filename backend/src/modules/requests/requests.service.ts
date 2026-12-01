import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { calculateDistanceKm } from '../../common/geo/haversine.js';
import {
  BloodRequestStatus,
  NotificationType,
  ResponseStatus,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type {
  CreateRequestDto,
  ListMyRequestsQuery,
  ListRequestsQuery,
  RespondToRequestDto,
} from './schemas/requests.schemas.js';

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

    return this.prisma.bloodRequest.create({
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
      },
    });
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

  async listRequests(query: ListRequestsQuery) {
    const hasCoords = query.lat !== undefined && query.lng !== undefined;

    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
      ...(query.urgency ? { urgency: query.urgency } : {}),
      ...(query.city
        ? { city: { contains: query.city, mode: 'insensitive' as const } }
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

    if (hasCoords) {
      filtered.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    }

    const total = filtered.length;
    const start = (query.page - 1) * query.limit;
    const items = filtered.slice(start, start + query.limit);

    return { items, total, page: query.page, limit: query.limit };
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

    if (actor.role === UserRole.USER && request.requesterId !== actor.id) {
      throw new ForbiddenException('You can only view your own blood requests');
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
    ownerId: string,
    requestId: string,
    dto: RespondToRequestDto,
  ) {
    const organization = await this.prisma.organization.findUnique({
      where: { ownerId },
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

      if (nextRequestStatus !== request.status) {
        await tx.bloodRequest.update({
          where: { id: requestId },
          data: { status: nextRequestStatus },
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
