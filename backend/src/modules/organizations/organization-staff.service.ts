import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hashPassword } from '../../common/crypto/password.js';
import {
  OrganizationStaffRole,
  UserRole,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  OrganizationAccessService,
  STAFF_ROLE_PERMISSIONS,
} from './organization-access.service.js';
import type { AddStaffDto, UpdateStaffDto } from './schemas/staff.schemas.js';

const STAFF_SELECT = {
  id: true,
  organizationId: true,
  userId: true,
  role: true,
  isActive: true,
  invitedById: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      isActive: true,
    },
  },
} as const;

@Injectable()
export class OrganizationStaffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgAccess: OrganizationAccessService,
  ) {}

  listRolesAndPermissions() {
    return Object.entries(STAFF_ROLE_PERMISSIONS).map(([role, permissions]) => ({
      role: role as OrganizationStaffRole,
      permissions,
    }));
  }

  async listStaff(actorId: string) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_STAFF',
    );

    const items = await this.prisma.organizationStaff.findMany({
      where: { organizationId: organization.id },
      select: STAFF_SELECT,
      orderBy: { createdAt: 'asc' },
    });

    return { organizationId: organization.id, items };
  }

  async addStaff(actorId: string, dto: AddStaffDto) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_STAFF',
    );

    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true, role: true },
    });

    if (existingUser) {
      if (existingUser.id === organization.ownerId) {
        throw new ConflictException(
          'Organization owner cannot be added as staff',
        );
      }
      if (existingUser.role === UserRole.ADMIN) {
        throw new BadRequestException(
          'Platform admin accounts cannot be added as organization staff',
        );
      }

      const existingMembership = await this.prisma.organizationStaff.findUnique(
        {
          where: {
            organizationId_userId: {
              organizationId: organization.id,
              userId: existingUser.id,
            },
          },
          select: { id: true },
        },
      );

      if (existingMembership) {
        throw new ConflictException(
          'User is already a staff member of this organization',
        );
      }

      return this.prisma.$transaction(async (tx) => {
        if (existingUser.role !== UserRole.ORGANIZATION) {
          await tx.user.update({
            where: { id: existingUser.id },
            data: { role: UserRole.ORGANIZATION },
          });
        }

        return tx.organizationStaff.create({
          data: {
            organizationId: organization.id,
            userId: existingUser.id,
            role: dto.role,
            invitedById: actorId,
          },
          select: STAFF_SELECT,
        });
      });
    }

    if (!dto.name || !dto.password) {
      throw new BadRequestException(
        'name and password are required when creating a new staff user',
      );
    }

    const passwordHash = await hashPassword(dto.password);

    return this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email: dto.email,
          passwordHash,
          name: dto.name!,
          phone: dto.phone,
          role: UserRole.ORGANIZATION,
        },
        select: { id: true },
      });

      return tx.organizationStaff.create({
        data: {
          organizationId: organization.id,
          userId: createdUser.id,
          role: dto.role,
          invitedById: actorId,
        },
        select: STAFF_SELECT,
      });
    });
  }

  async updateStaff(actorId: string, staffId: string, dto: UpdateStaffDto) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_STAFF',
    );

    const existing = await this.prisma.organizationStaff.findFirst({
      where: { id: staffId, organizationId: organization.id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Staff member not found');
    }

    return this.prisma.organizationStaff.update({
      where: { id: existing.id },
      data: dto,
      select: STAFF_SELECT,
    });
  }

  async removeStaff(actorId: string, staffId: string) {
    const { organization } = await this.orgAccess.resolveForUser(
      actorId,
      'MANAGE_STAFF',
    );

    const existing = await this.prisma.organizationStaff.findFirst({
      where: { id: staffId, organizationId: organization.id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Staff member not found');
    }

    await this.prisma.organizationStaff.delete({
      where: { id: existing.id },
    });

    return { removed: true, id: existing.id };
  }
}
