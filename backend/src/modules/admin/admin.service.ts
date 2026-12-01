import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  NotificationType,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type {
  ListOrganizationsAdminQuery,
  ListUsersAdminQuery,
  UpdateUserStatusDto,
  VerifyOrganizationDto,
} from './schemas/admin.schemas.js';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async listOrganizations(query: ListOrganizationsAdminQuery) {
    const where = {
      ...(query.verificationStatus
        ? { verificationStatus: query.verificationStatus }
        : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' as const } },
              { city: { contains: query.q, mode: 'insensitive' as const } },
              { email: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.organization.findMany({
        where,
        include: {
          owner: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              isActive: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.organization.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async verifyOrganization(organizationId: string, dto: VerifyOrganizationDto) {
    const existing = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true, ownerId: true },
    });

    if (!existing) {
      throw new NotFoundException('Organization not found');
    }

    const updated = await this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        verificationStatus: dto.status,
        verificationNotes: dto.verificationNotes,
        verifiedAt:
          dto.status === VerificationStatus.VERIFIED ? new Date() : null,
      },
    });

    await this.notifications.notifyUser({
      userId: existing.ownerId,
      type: NotificationType.ORGANIZATION_VERIFICATION,
      title: `Organization ${dto.status.toLowerCase()}`,
      message: dto.verificationNotes
        ? `${existing.name} status updated to ${dto.status}: ${dto.verificationNotes}`
        : `${existing.name} status updated to ${dto.status}.`,
      referenceId: updated.id,
    });

    return updated;
  }

  async listUsers(query: ListUsersAdminQuery) {
    const where = {
      ...(query.role ? { role: query.role } : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' as const } },
              { email: { contains: query.q, mode: 'insensitive' as const } },
              { city: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          role: true,
          isActive: true,
          city: true,
          state: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async updateUserStatus(
    userId: string,
    dto: UpdateUserStatusDto,
    currentAdminId: string,
  ) {
    if (userId === currentAdminId && !dto.isActive) {
      throw new BadRequestException('Cannot deactivate your own account');
    }

    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { isActive: dto.isActive },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });
  }
}
