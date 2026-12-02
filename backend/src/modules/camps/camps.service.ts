import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { calculateDistanceKm } from '../../common/geo/haversine.js';
import type { PaginationQuery } from '../../common/schemas/common.schemas.js';
import {
  CampRegistrationStatus,
  CampStatus,
  NotificationType,
  UserRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type {
  CreateCampDto,
  ListCampRegistrationsQuery,
  ListCampsQuery,
  RegisterCampDto,
  UpdateCampDto,
  UpdateCampRegistrationDto,
} from './schemas/camps.schemas.js';

@Injectable()
export class CampsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgAccess: OrganizationAccessService,
    private readonly notifications: NotificationsService,
  ) {}

  async createCamp(actorId: string, dto: CreateCampDto) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_CAMPS',
    );

    if (organization.verificationStatus !== VerificationStatus.VERIFIED) {
      throw new ForbiddenException(
        'Only verified organizations can create donation camps',
      );
    }

    return this.prisma.donationCamp.create({
      data: {
        organizationId: organization.id,
        title: dto.title,
        description: dto.description,
        venueName: dto.venueName,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        latitude: dto.latitude,
        longitude: dto.longitude,
        startTime: dto.startTime,
        endTime: dto.endTime,
        capacity: dto.capacity,
        contactPhone: dto.contactPhone,
        createdById: actorId,
      },
    });
  }

  async updateCamp(
    actor: AuthenticatedUser,
    campId: string,
    dto: UpdateCampDto,
  ) {
    const existing = await this.prisma.donationCamp.findUnique({
      where: { id: campId },
      select: { id: true, organizationId: true },
    });

    if (!existing) {
      throw new NotFoundException('Donation camp not found');
    }

    if (actor.role === UserRole.ORGANIZATION) {
      const { organization } = await this.orgAccess.resolveForUser(
        actor.id,
        'MANAGE_CAMPS',
      );
      if (existing.organizationId !== organization.id) {
        throw new ForbiddenException(
          'You can only update camps belonging to your organization',
        );
      }
    }

    return this.prisma.donationCamp.update({
      where: { id: existing.id },
      data: dto,
    });
  }

  async discoverCamps(query: ListCampsQuery) {
    const hasCoords = query.lat !== undefined && query.lng !== undefined;

    const where = {
      status: query.status ?? {
        in: [CampStatus.UPCOMING, CampStatus.ONGOING],
      },
      ...(query.organizationId
        ? { organizationId: query.organizationId }
        : {}),
      ...(query.city
        ? { city: { contains: query.city, mode: 'insensitive' as const } }
        : {}),
      ...(query.fromDate || query.toDate
        ? {
            startTime: {
              ...(query.fromDate ? { gte: query.fromDate } : {}),
              ...(query.toDate ? { lte: query.toDate } : {}),
            },
          }
        : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' as const } },
              {
                venueName: { contains: query.q, mode: 'insensitive' as const },
              },
              { city: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const camps = await this.prisma.donationCamp.findMany({
      where,
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            type: true,
            phone: true,
          },
        },
        _count: {
          select: {
            registrations: {
              where: {
                status: { not: CampRegistrationStatus.CANCELLED },
              },
            },
          },
        },
      },
      orderBy: { startTime: 'asc' },
    });

    const withDistance = camps
      .map((camp) => {
        const distanceKm =
          hasCoords && camp.latitude !== null && camp.longitude !== null
            ? calculateDistanceKm(
                query.lat!,
                query.lng!,
                camp.latitude,
                camp.longitude,
              )
            : null;
        return { ...camp, distanceKm };
      })
      .filter((camp) => {
        if (!hasCoords) return true;
        return camp.distanceKm !== null && camp.distanceKm <= query.radiusKm;
      });

    if (hasCoords) {
      withDistance.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    }

    const total = withDistance.length;
    const start = (query.page - 1) * query.limit;
    const items = withDistance.slice(start, start + query.limit);

    return { items, total, page: query.page, limit: query.limit };
  }

  async getCampById(campId: string) {
    const camp = await this.prisma.donationCamp.findUnique({
      where: { id: campId },
      include: {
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
        _count: {
          select: {
            registrations: {
              where: {
                status: { not: CampRegistrationStatus.CANCELLED },
              },
            },
          },
        },
      },
    });

    if (!camp) {
      throw new NotFoundException('Donation camp not found');
    }

    return camp;
  }

  async registerForCamp(
    userId: string,
    campId: string,
    dto: RegisterCampDto,
  ) {
    const camp = await this.prisma.donationCamp.findUnique({
      where: { id: campId },
      select: {
        id: true,
        title: true,
        status: true,
        capacity: true,
      },
    });

    if (!camp) {
      throw new NotFoundException('Donation camp not found');
    }

    if (
      camp.status !== CampStatus.UPCOMING &&
      camp.status !== CampStatus.ONGOING
    ) {
      throw new BadRequestException(
        `Cannot register for camp with status ${camp.status}`,
      );
    }

    const existing = await this.prisma.campRegistration.findUnique({
      where: {
        campId_userId: { campId, userId },
      },
    });

    if (existing && existing.status !== CampRegistrationStatus.CANCELLED) {
      throw new ConflictException('Already registered for this donation camp');
    }

    if (camp.capacity !== null) {
      const activeCount = await this.prisma.campRegistration.count({
        where: {
          campId,
          status: { not: CampRegistrationStatus.CANCELLED },
        },
      });
      if (activeCount >= camp.capacity) {
        throw new BadRequestException('Donation camp has reached capacity');
      }
    }

    const [user, donor] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, phone: true, email: true },
      }),
      this.prisma.donor.findUnique({
        where: { userId },
        select: { id: true, bloodGroup: true },
      }),
    ]);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (existing) {
      return this.prisma.campRegistration.update({
        where: { id: existing.id },
        data: {
          status: CampRegistrationStatus.REGISTERED,
          fullName: dto.fullName ?? user.name,
          phone: dto.phone ?? user.phone,
          bloodGroup: dto.bloodGroup ?? donor?.bloodGroup,
          notes: dto.notes,
        },
      });
    }

    return this.prisma.campRegistration.create({
      data: {
        campId,
        userId,
        donorId: donor?.id,
        fullName: dto.fullName ?? user.name,
        phone: dto.phone ?? user.phone,
        email: user.email,
        bloodGroup: dto.bloodGroup ?? donor?.bloodGroup,
        notes: dto.notes,
      },
    });
  }

  async cancelMyRegistration(userId: string, campId: string) {
    const existing = await this.prisma.campRegistration.findUnique({
      where: { campId_userId: { campId, userId } },
    });

    if (!existing) {
      throw new NotFoundException('Camp registration not found');
    }

    if (existing.status === CampRegistrationStatus.CANCELLED) {
      throw new BadRequestException('Registration is already cancelled');
    }

    return this.prisma.campRegistration.update({
      where: { id: existing.id },
      data: { status: CampRegistrationStatus.CANCELLED },
    });
  }

  async listMyRegistrations(userId: string, query: PaginationQuery) {
    const where = { userId };
    const [items, total] = await Promise.all([
      this.prisma.campRegistration.findMany({
        where,
        include: {
          camp: {
            include: {
              organization: {
                select: { id: true, name: true, phone: true },
              },
            },
          },
        },
        orderBy: { registeredAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.campRegistration.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async listCampRegistrations(
    actor: AuthenticatedUser,
    campId: string,
    query: ListCampRegistrationsQuery,
  ) {
    await this.assertCampAccess(actor, campId);

    const where = {
      campId,
      ...(query.status ? { status: query.status } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.campRegistration.findMany({
        where,
        orderBy: { registeredAt: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.campRegistration.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async updateRegistrationStatus(
    actor: AuthenticatedUser,
    campId: string,
    registrationId: string,
    dto: UpdateCampRegistrationDto,
  ) {
    await this.assertCampAccess(actor, campId);

    const existing = await this.prisma.campRegistration.findFirst({
      where: { id: registrationId, campId },
    });

    if (!existing) {
      throw new NotFoundException('Camp registration not found');
    }

    return this.prisma.campRegistration.update({
      where: { id: existing.id },
      data: {
        status: dto.status,
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        ...(dto.status === CampRegistrationStatus.CHECKED_IN &&
        !existing.checkedInAt
          ? { checkedInAt: new Date() }
          : {}),
      },
    });
  }

  async sendCampReminders(actor: AuthenticatedUser, campId: string) {
    const camp = await this.assertCampAccess(actor, campId);

    const registrations = await this.prisma.campRegistration.findMany({
      where: {
        campId,
        status: CampRegistrationStatus.REGISTERED,
        userId: { not: null },
        reminderSentAt: null,
      },
      select: { id: true, userId: true },
    });

    let sentCount = 0;
    const now = new Date();
    for (const reg of registrations) {
      if (!reg.userId) continue;
      const notification = await this.notifications.notifyUser({
        userId: reg.userId,
        type: NotificationType.CAMP_REMINDER,
        title: `Reminder: ${camp.title}`,
        message: `Donation camp at ${camp.venueName}, ${camp.city} starts on ${camp.startTime.toISOString()}.`,
        referenceId: camp.id,
      });
      await this.prisma.campRegistration.update({
        where: { id: reg.id },
        data: { reminderSentAt: now },
      });
      if (notification) {
        sentCount += 1;
      }
    }

    return { totalEligible: registrations.length, sentCount };
  }

  private async assertCampAccess(actor: AuthenticatedUser, campId: string) {
    const camp = await this.prisma.donationCamp.findUnique({
      where: { id: campId },
      select: {
        id: true,
        organizationId: true,
        title: true,
        venueName: true,
        city: true,
        startTime: true,
      },
    });

    if (!camp) {
      throw new NotFoundException('Donation camp not found');
    }

    if (actor.role === UserRole.ORGANIZATION) {
      const { organization } = await this.orgAccess.resolveForUser(
        actor.id,
        'MANAGE_CAMPS',
      );
      if (camp.organizationId !== organization.id) {
        throw new ForbiddenException(
          'You can only manage camps belonging to your organization',
        );
      }
    }

    return camp;
  }
}
