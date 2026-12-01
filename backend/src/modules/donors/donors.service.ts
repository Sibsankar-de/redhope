import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { UserRole } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  CreateManagedDonorDto,
  ListDonorsQuery,
  RegisterSelfDonorDto,
  UpdateManagedDonorDto,
  UpdateSelfDonorDto,
} from './schemas/donors.schemas.js';

@Injectable()
export class DonorsService {
  constructor(private readonly prisma: PrismaService) {}

  async registerSelf(userId: string, dto: RegisterSelfDonorDto) {
    const existing = await this.prisma.donor.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('User is already registered as a donor');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        phone: true,
        email: true,
        city: true,
        state: true,
        address: true,
        latitude: true,
        longitude: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.donor.create({
      data: {
        userId,
        fullName: dto.fullName ?? user.name,
        phone: dto.phone ?? user.phone,
        email: user.email,
        bloodGroup: dto.bloodGroup,
        age: dto.age,
        weightKg: dto.weightKg,
        isAvailable: dto.isAvailable,
        lastDonationDate: dto.lastDonationDate,
        city: dto.city ?? user.city,
        state: dto.state ?? user.state,
        address: dto.address ?? user.address,
        latitude: dto.latitude ?? user.latitude,
        longitude: dto.longitude ?? user.longitude,
        medicalNotes: dto.medicalNotes,
      },
    });
  }

  async getSelf(userId: string) {
    const donor = await this.prisma.donor.findUnique({
      where: { userId },
    });

    if (!donor) {
      throw new NotFoundException('Donor profile not found');
    }

    return donor;
  }

  async updateSelf(userId: string, dto: UpdateSelfDonorDto) {
    const existing = await this.prisma.donor.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Donor profile not found');
    }

    return this.prisma.donor.update({
      where: { id: existing.id },
      data: dto,
    });
  }

  async listDonors(actor: AuthenticatedUser, query: ListDonorsQuery) {
    let managedByOrgId: string | undefined;
    if (query.scope === 'mine' && actor.role === UserRole.ORGANIZATION) {
      const org = await this.prisma.organization.findUnique({
        where: { ownerId: actor.id },
        select: { id: true },
      });
      if (!org) {
        throw new NotFoundException('Organization profile not found');
      }
      managedByOrgId = org.id;
    }

    const where = {
      ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
      ...(query.isAvailable !== undefined
        ? { isAvailable: query.isAvailable }
        : {}),
      ...(query.city
        ? { city: { contains: query.city, mode: 'insensitive' as const } }
        : {}),
      ...(managedByOrgId ? { managedByOrgId } : {}),
      ...(query.q
        ? {
            OR: [
              { fullName: { contains: query.q, mode: 'insensitive' as const } },
              { phone: { contains: query.q, mode: 'insensitive' as const } },
              { city: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.donor.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.donor.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async createManagedDonor(
    actor: AuthenticatedUser,
    dto: CreateManagedDonorDto,
  ) {
    let managedByOrgId: string | null = null;
    if (actor.role === UserRole.ORGANIZATION) {
      const org = await this.prisma.organization.findUnique({
        where: { ownerId: actor.id },
        select: { id: true },
      });
      if (!org) {
        throw new NotFoundException('Organization profile not found');
      }
      managedByOrgId = org.id;
    }

    return this.prisma.donor.create({
      data: {
        managedByOrgId,
        fullName: dto.fullName,
        phone: dto.phone,
        email: dto.email,
        bloodGroup: dto.bloodGroup,
        age: dto.age,
        weightKg: dto.weightKg,
        isAvailable: dto.isAvailable,
        lastDonationDate: dto.lastDonationDate,
        city: dto.city,
        state: dto.state,
        address: dto.address,
        latitude: dto.latitude,
        longitude: dto.longitude,
        medicalNotes: dto.medicalNotes,
      },
    });
  }

  async updateManagedDonor(
    actor: AuthenticatedUser,
    donorId: string,
    dto: UpdateManagedDonorDto,
  ) {
    const existing = await this.prisma.donor.findUnique({
      where: { id: donorId },
      select: { id: true, managedByOrgId: true },
    });

    if (!existing) {
      throw new NotFoundException('Donor not found');
    }

    if (actor.role === UserRole.ORGANIZATION) {
      const org = await this.prisma.organization.findUnique({
        where: { ownerId: actor.id },
        select: { id: true },
      });
      if (!org || existing.managedByOrgId !== org.id) {
        throw new ForbiddenException(
          'You can only update donors managed by your organization',
        );
      }
    }

    return this.prisma.donor.update({
      where: { id: donorId },
      data: dto,
    });
  }
}
