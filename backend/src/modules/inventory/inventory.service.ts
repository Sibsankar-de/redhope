import { Injectable, NotFoundException } from '@nestjs/common';
import { calculateDistanceKm } from '../../common/geo/haversine.js';
import {
  AvailabilityStatus,
  BloodGroup,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  ListInventoryHistoryQuery,
  SearchBloodQuery,
  UpdateInventoryDto,
} from './schemas/inventory.schemas.js';

function resolveAvailabilityStatus(
  unitsAvailable: number,
  requestedStatus?: AvailabilityStatus,
): AvailabilityStatus {
  if (unitsAvailable === 0) {
    return AvailabilityStatus.OUT_OF_STOCK;
  }
  if (requestedStatus && requestedStatus !== AvailabilityStatus.OUT_OF_STOCK) {
    return requestedStatus;
  }
  if (unitsAvailable <= 3) {
    return AvailabilityStatus.CRITICAL;
  }
  if (unitsAvailable <= 10) {
    return AvailabilityStatus.LOW;
  }
  return AvailabilityStatus.AVAILABLE;
}

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyInventory(ownerId: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { ownerId },
      select: { id: true, name: true, verificationStatus: true },
    });

    if (!organization) {
      throw new NotFoundException('Organization profile not found');
    }

    const items = await this.prisma.bloodInventory.findMany({
      where: { organizationId: organization.id },
      orderBy: { bloodGroup: 'asc' },
    });

    return { organization, items };
  }

  async updateBloodGroupInventory(
    ownerId: string,
    bloodGroup: BloodGroup,
    dto: UpdateInventoryDto,
  ) {
    const organization = await this.prisma.organization.findUnique({
      where: { ownerId },
      select: { id: true },
    });

    if (!organization) {
      throw new NotFoundException('Organization profile not found');
    }

    return this.updateOrganizationInventory(
      organization.id,
      ownerId,
      bloodGroup,
      dto,
    );
  }

  /**
   * Updates one blood group's stock for an organization the caller has already
   * authorized `actorId` to manage, recording an audit history entry.
   */
  async updateOrganizationInventory(
    organizationId: string,
    actorId: string,
    bloodGroup: BloodGroup,
    dto: UpdateInventoryDto,
  ) {
    const nextStatus = resolveAvailabilityStatus(dto.unitsAvailable, dto.status);

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.bloodInventory.findUnique({
        where: {
          organizationId_bloodGroup: {
            organizationId,
            bloodGroup,
          },
        },
      });

      const previousUnits = existing?.unitsAvailable ?? 0;
      const previousStatus =
        existing?.status ?? AvailabilityStatus.OUT_OF_STOCK;

      const updated = await tx.bloodInventory.upsert({
        where: {
          organizationId_bloodGroup: {
            organizationId,
            bloodGroup,
          },
        },
        create: {
          organizationId,
          bloodGroup,
          unitsAvailable: dto.unitsAvailable,
          status: nextStatus,
          notes: dto.notes ?? undefined,
        },
        update: {
          unitsAvailable: dto.unitsAvailable,
          status: nextStatus,
          ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        },
      });

      await tx.inventoryHistory.create({
        data: {
          organizationId,
          bloodGroup,
          previousUnits,
          newUnits: dto.unitsAvailable,
          changeDelta: dto.unitsAvailable - previousUnits,
          previousStatus,
          newStatus: nextStatus,
          reason: dto.reason,
          updatedById: actorId,
        },
      });

      return updated;
    });
  }

  async getMyInventoryHistory(
    ownerId: string,
    query: ListInventoryHistoryQuery,
  ) {
    const organization = await this.prisma.organization.findUnique({
      where: { ownerId },
      select: { id: true },
    });

    if (!organization) {
      throw new NotFoundException('Organization profile not found');
    }

    const where = {
      organizationId: organization.id,
      ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.inventoryHistory.findMany({
        where,
        include: {
          updatedBy: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.inventoryHistory.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async searchBlood(query: SearchBloodQuery) {
    const hasCoords = query.lat !== undefined && query.lng !== undefined;

    const rows = await this.prisma.bloodInventory.findMany({
      where: {
        ...(query.bloodGroup ? { bloodGroup: query.bloodGroup } : {}),
        unitsAvailable: { gte: query.minUnits },
        ...(query.includeOutOfStock
          ? {}
          : { status: { not: AvailabilityStatus.OUT_OF_STOCK } }),
        organization: {
          verificationStatus: VerificationStatus.VERIFIED,
          ...(query.city
            ? { city: { contains: query.city, mode: 'insensitive' as const } }
            : {}),
        },
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            type: true,
            phone: true,
            email: true,
            address: true,
            city: true,
            state: true,
            postalCode: true,
            latitude: true,
            longitude: true,
            operatingHours: true,
          },
        },
      },
      orderBy: { unitsAvailable: 'desc' },
    });

    const filtered = rows
      .map((row) => {
        const distanceKm =
          hasCoords &&
          row.organization.latitude !== null &&
          row.organization.longitude !== null
            ? calculateDistanceKm(
                query.lat!,
                query.lng!,
                row.organization.latitude,
                row.organization.longitude,
              )
            : null;
        return {
          inventoryId: row.id,
          bloodGroup: row.bloodGroup,
          unitsAvailable: row.unitsAvailable,
          status: row.status,
          notes: row.notes,
          updatedAt: row.updatedAt,
          distanceKm,
          organization: row.organization,
        };
      })
      .filter((item) => {
        if (!hasCoords) {
          return true;
        }
        return item.distanceKm !== null && item.distanceKm <= query.radiusKm;
      });

    if (hasCoords) {
      filtered.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    }

    const total = filtered.length;
    const start = (query.page - 1) * query.limit;
    const items = filtered.slice(start, start + query.limit);

    return { items, total, page: query.page, limit: query.limit };
  }
}
