import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OrganizationStaffRole,
  VerificationStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export type OrgPermission =
  | 'MANAGE_STAFF'
  | 'MANAGE_ORGANIZATION'
  | 'MANAGE_INVENTORY'
  | 'MANAGE_DONORS'
  | 'MANAGE_REQUESTS'
  | 'MANAGE_CAMPS'
  | 'MANAGE_CAMPAIGNS'
  | 'MANAGE_DONATIONS'
  | 'VIEW_REPORTS';

export const STAFF_ROLE_PERMISSIONS: Record<
  OrganizationStaffRole,
  readonly OrgPermission[]
> = {
  [OrganizationStaffRole.OWNER]: [
    'MANAGE_STAFF',
    'MANAGE_ORGANIZATION',
    'MANAGE_INVENTORY',
    'MANAGE_DONORS',
    'MANAGE_REQUESTS',
    'MANAGE_CAMPS',
    'MANAGE_CAMPAIGNS',
    'MANAGE_DONATIONS',
    'VIEW_REPORTS',
  ],
  [OrganizationStaffRole.ADMIN]: [
    'MANAGE_STAFF',
    'MANAGE_ORGANIZATION',
    'MANAGE_INVENTORY',
    'MANAGE_DONORS',
    'MANAGE_REQUESTS',
    'MANAGE_CAMPS',
    'MANAGE_CAMPAIGNS',
    'MANAGE_DONATIONS',
    'VIEW_REPORTS',
  ],
  [OrganizationStaffRole.COORDINATOR]: [
    'MANAGE_REQUESTS',
    'MANAGE_DONORS',
    'MANAGE_CAMPS',
    'MANAGE_CAMPAIGNS',
    'MANAGE_DONATIONS',
    'VIEW_REPORTS',
  ],
  [OrganizationStaffRole.INVENTORY_MANAGER]: [
    'MANAGE_INVENTORY',
    'MANAGE_DONATIONS',
    'VIEW_REPORTS',
  ],
  [OrganizationStaffRole.STAFF]: [
    'MANAGE_DONORS',
    'MANAGE_CAMPS',
    'VIEW_REPORTS',
  ],
};

export interface ResolvedOrganizationAccess {
  organization: {
    id: string;
    name: string;
    verificationStatus: VerificationStatus;
    city: string;
    state: string;
    ownerId: string;
  };
  staffRole: OrganizationStaffRole;
  permissions: readonly OrgPermission[];
}

@Injectable()
export class OrganizationAccessService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Users who act for each organization with `permission`: the owner plus
   * active staff whose role grants it. Organizations with none map to `[]`.
   */
  async listMembersWithPermission(
    organizationIds: readonly string[],
    permission: OrgPermission,
  ): Promise<Map<string, string[]>> {
    const members = new Map<string, string[]>(
      organizationIds.map((id) => [id, []]),
    );
    if (organizationIds.length === 0) {
      return members;
    }

    const rolesWithPermission = (
      Object.entries(STAFF_ROLE_PERMISSIONS) as Array<
        [OrganizationStaffRole, readonly OrgPermission[]]
      >
    )
      .filter(([, permissions]) => permissions.includes(permission))
      .map(([role]) => role);

    const [organizations, staff] = await Promise.all([
      this.prisma.organization.findMany({
        where: { id: { in: [...organizationIds] } },
        select: { id: true, ownerId: true },
      }),
      this.prisma.organizationStaff.findMany({
        where: {
          organizationId: { in: [...organizationIds] },
          isActive: true,
          role: { in: rolesWithPermission },
          user: { isActive: true },
        },
        select: { organizationId: true, userId: true },
      }),
    ]);

    for (const org of organizations) {
      members.get(org.id)!.push(org.ownerId);
    }
    for (const member of staff) {
      const list = members.get(member.organizationId)!;
      if (!list.includes(member.userId)) list.push(member.userId);
    }
    return members;
  }

  async resolveForUser(
    userId: string,
    requiredPermission?: OrgPermission,
  ): Promise<ResolvedOrganizationAccess> {
    const owned = await this.prisma.organization.findUnique({
      where: { ownerId: userId },
      select: {
        id: true,
        name: true,
        verificationStatus: true,
        city: true,
        state: true,
        ownerId: true,
      },
    });

    if (owned) {
      return {
        organization: owned,
        staffRole: OrganizationStaffRole.OWNER,
        permissions: STAFF_ROLE_PERMISSIONS[OrganizationStaffRole.OWNER],
      };
    }

    const membership = await this.prisma.organizationStaff.findFirst({
      where: { userId, isActive: true },
      select: {
        role: true,
        organization: {
          select: {
            id: true,
            name: true,
            verificationStatus: true,
            city: true,
            state: true,
            ownerId: true,
          },
        },
      },
    });

    if (!membership) {
      throw new NotFoundException('Organization profile not found');
    }

    const permissions = STAFF_ROLE_PERMISSIONS[membership.role];
    if (requiredPermission && !permissions.includes(requiredPermission)) {
      throw new ForbiddenException(
        `Missing required organization permission: ${requiredPermission}`,
      );
    }

    return {
      organization: membership.organization,
      staffRole: membership.role,
      permissions,
    };
  }
}
