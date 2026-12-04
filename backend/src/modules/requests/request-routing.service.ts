import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import {
  DonorResponseStatus,
  UserRole,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrganizationAccessService } from '../organizations/organization-access.service.js';
import type { ListRoutedRequestsQuery } from './schemas/requests.schemas.js';

/** Donors who agreed to help share their phone so the requester and blood bank can coordinate. */
const CONTACT_SHARED_STATUSES: ReadonlySet<DonorResponseStatus> = new Set([
  DonorResponseStatus.ACCEPTED,
  DonorResponseStatus.COMPLETED,
]);

const DONOR_RESPONSE_ORDER: Record<DonorResponseStatus, number> = {
  [DonorResponseStatus.ACCEPTED]: 0,
  [DonorResponseStatus.COMPLETED]: 1,
  [DonorResponseStatus.NOTIFIED]: 2,
  [DonorResponseStatus.DECLINED]: 3,
  [DonorResponseStatus.CANCELLED]: 4,
};

function countByStatus(responses: ReadonlyArray<{ status: DonorResponseStatus }>) {
  const counts = { alerted: responses.length, accepted: 0, completed: 0, declined: 0 };
  for (const { status } of responses) {
    if (status === DonorResponseStatus.ACCEPTED) counts.accepted += 1;
    if (status === DonorResponseStatus.COMPLETED) counts.completed += 1;
    if (status === DonorResponseStatus.DECLINED) counts.declined += 1;
  }
  return counts;
}

/** Read models for how a request travels: to organizations and to donors. */
@Injectable()
export class RequestRoutingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgAccess: OrganizationAccessService,
  ) {}

  /** Requests routed to the actor's organization, newest first, for the dashboard. */
  async listRoutedRequests(actor: AuthenticatedUser, query: ListRoutedRequestsQuery) {
    const { organization } = await this.orgAccess.resolveForUser(actor.id, 'MANAGE_REQUESTS');
    const where = {
      organizationId: organization.id,
      ...(query.status ? { status: query.status } : {}),
    };

    const [routes, total] = await Promise.all([
      this.prisma.bloodRequestDistribution.findMany({
        where,
        orderBy: { notifiedAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: {
          status: true,
          compatibleUnits: true,
          notifiedAt: true,
          respondedAt: true,
          request: {
            include: {
              donorResponses: { select: { status: true } },
              responses: {
                include: {
                  organization: {
                    select: { id: true, name: true, type: true, phone: true, email: true, city: true, state: true },
                  },
                },
                orderBy: { updatedAt: 'desc' },
              },
            },
          },
        },
      }),
      this.prisma.bloodRequestDistribution.count({ where }),
    ]);

    return {
      items: routes.map(({ request: { donorResponses, ...request }, ...routing }) => ({
        routing,
        request,
        donors: countByStatus(donorResponses),
      })),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  /**
   * Donor responses to a request. Visible to the requester, admins, and staff
   * of organizations the request was routed or targeted to.
   */
  async listDonorResponses(actor: AuthenticatedUser, requestId: string) {
    await this.assertCanViewDonorResponses(actor, requestId);

    const responses = await this.prisma.donorRequestResponse.findMany({
      where: { requestId },
      select: {
        id: true,
        status: true,
        message: true,
        respondedAt: true,
        createdAt: true,
        donor: { select: { fullName: true, bloodGroup: true, city: true, phone: true } },
      },
    });

    return responses
      .map(({ donor: { phone, ...donor }, ...response }) => ({
        ...response,
        donor: { ...donor, phone: CONTACT_SHARED_STATUSES.has(response.status) ? phone : null },
      }))
      .sort(
        (a, b) =>
          DONOR_RESPONSE_ORDER[a.status] - DONOR_RESPONSE_ORDER[b.status] ||
          (b.respondedAt?.getTime() ?? 0) - (a.respondedAt?.getTime() ?? 0),
      );
  }

  private async assertCanViewDonorResponses(actor: AuthenticatedUser, requestId: string) {
    const request = await this.prisma.bloodRequest.findUnique({
      where: { id: requestId },
      select: { requesterId: true, targetOrganizationId: true },
    });
    if (!request) {
      throw new NotFoundException('Blood request not found');
    }
    if (actor.role === UserRole.ADMIN || request.requesterId === actor.id) {
      return;
    }
    if (actor.role === UserRole.ORGANIZATION) {
      const { organization } = await this.orgAccess.resolveForUser(actor.id, 'MANAGE_REQUESTS');
      const routed =
        request.targetOrganizationId === organization.id ||
        (await this.prisma.bloodRequestDistribution.count({
          where: { requestId, organizationId: organization.id },
        })) > 0;
      if (routed) return;
    }
    throw new ForbiddenException('You do not have access to donor responses for this request');
  }
}
