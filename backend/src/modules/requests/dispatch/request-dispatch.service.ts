import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleInit,
} from '@nestjs/common';
import { defineJob, JobQueue } from '../../../common/queue/job-queue.js';
import {
  BloodRequestStatus,
  DistributionStatus,
  DonorResponseStatus,
  InventoryMatchStatus,
  NotificationType,
  UserRole,
} from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import {
  NotificationsService,
  type CreateNotificationInput,
} from '../../notifications/notifications.service.js';
import { OrganizationAccessService } from '../../organizations/organization-access.service.js';
import {
  assessInventory,
  shouldAlertDonors,
  type DonorAlertPolicy,
  type InventoryAssessment,
} from './inventory-assessment.js';
import { RequestMatchingService, type MatchableRequest } from './request-matching.service.js';

export const DISPATCH_BLOOD_REQUEST = defineJob<{ requestId: string }>('blood-request.dispatch');

const RECOVERY_WINDOW_MS = 24 * 60 * 60 * 1000;
const DISPATCHABLE_STATUSES: readonly BloodRequestStatus[] = [
  BloodRequestStatus.OPEN,
  BloodRequestStatus.ACCEPTED,
  BloodRequestStatus.PARTIALLY_FULFILLED,
];

export interface DispatchOptions {
  radiusKm: number;
  /** Route only to these verified organizations instead of nearby ones. */
  organizationIds?: readonly string[];
  donorPolicy: DonorAlertPolicy;
}

export const AUTOMATIC_DISPATCH: DispatchOptions = { radiusKm: 25, donorPolicy: 'WHEN_SHORT' };

export interface DispatchResult {
  requestId: string;
  inventoryMatch: InventoryAssessment['status'];
  totalCompatibleUnits: number;
  /** Organizations newly routed to by this dispatch. */
  distributedOrgCount: number;
  /** Donors newly alerted by this dispatch. */
  notifiedDonorCount: number;
}

type DispatchableRequest = MatchableRequest & {
  unitsRequired: number;
  unitsFulfilled: number;
  urgency: string;
  status: BloodRequestStatus;
  state: string;
  hospitalName: string | null;
  dispatchedAt: Date | null;
};

function bloodLabel(group: string): string {
  return group.replace('_POS', '+').replace('_NEG', '-');
}

/**
 * Routes a blood request after it is created, off the request path:
 * 1. assess compatible stock at nearby verified organizations;
 * 2. route the request to them and alert their request managers;
 * 3. when stock falls short, alert eligible nearby donors;
 * 4. record the outcome on the request and tell the requester.
 * Re-running a dispatch only alerts organizations and donors not reached before.
 */
@Injectable()
export class RequestDispatchService implements OnModuleInit, OnApplicationBootstrap {
  private readonly logger = new Logger(RequestDispatchService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: JobQueue,
    private readonly matching: RequestMatchingService,
    private readonly notifications: NotificationsService,
    private readonly orgAccess: OrganizationAccessService,
  ) {}

  onModuleInit(): void {
    this.queue.process(DISPATCH_BLOOD_REQUEST, async ({ requestId }) => {
      await this.dispatch(requestId, AUTOMATIC_DISPATCH);
    });
  }

  /** Re-queues recent requests whose dispatch was lost (the queue is in-memory). */
  async onApplicationBootstrap(): Promise<void> {
    const stranded = await this.prisma.bloodRequest.findMany({
      where: {
        dispatchedAt: null,
        status: { in: [...DISPATCHABLE_STATUSES] },
        createdAt: { gte: new Date(Date.now() - RECOVERY_WINDOW_MS) },
      },
      select: { id: true },
    });
    for (const { id } of stranded) {
      this.schedule(id);
    }
    if (stranded.length > 0) {
      this.logger.log(`Re-queued ${stranded.length} undispatched blood request(s)`);
    }
  }

  schedule(requestId: string): void {
    this.queue.enqueue(DISPATCH_BLOOD_REQUEST, { requestId });
  }

  /** Returns null when the request no longer exists or is closed. */
  async dispatch(requestId: string, options: DispatchOptions): Promise<DispatchResult | null> {
    const request = await this.prisma.bloodRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        requesterId: true,
        bloodGroup: true,
        unitsRequired: true,
        unitsFulfilled: true,
        urgency: true,
        status: true,
        city: true,
        state: true,
        latitude: true,
        longitude: true,
        hospitalName: true,
        targetOrganizationId: true,
        dispatchedAt: true,
      },
    });
    if (!request || !DISPATCHABLE_STATUSES.includes(request.status)) {
      return null;
    }

    const unitsNeeded = Math.max(0, request.unitsRequired - request.unitsFulfilled);
    const organizations = await this.matching.findCandidateOrganizations(request, options);
    const assessment = assessInventory(
      request.bloodGroup,
      unitsNeeded,
      organizations.map((org) => ({ organizationId: org.id, stock: org.stock })),
    );

    const newOrganizationIds = await this.routeToOrganizations(request, assessment);
    await this.alertOrganizations(request, assessment, newOrganizationIds);

    const notifiedDonorCount = shouldAlertDonors(options.donorPolicy, assessment.status)
      ? await this.alertDonors(request, options.radiusKm)
      : 0;

    const result: DispatchResult = {
      requestId: request.id,
      inventoryMatch: assessment.status,
      totalCompatibleUnits: assessment.totalCompatibleUnits,
      distributedOrgCount: newOrganizationIds.length,
      notifiedDonorCount,
    };
    await this.recordOutcome(request, result);
    return result;
  }

  /** Notifies the request managers of every organization the request was routed to. */
  async notifyRoutedOrganizations(
    requestId: string,
    notification: Omit<CreateNotificationInput, 'userId' | 'referenceId'>,
  ): Promise<void> {
    const routes = await this.prisma.bloodRequestDistribution.findMany({
      where: { requestId, status: { not: DistributionStatus.DECLINED } },
      select: { organizationId: true },
    });
    const members = await this.orgAccess.listMembersWithPermission(
      routes.map((r) => r.organizationId),
      'MANAGE_REQUESTS',
    );
    for (const userId of new Set([...members.values()].flat())) {
      await this.notifications.notifyUser({ ...notification, userId, referenceId: requestId });
    }
  }

  private async routeToOrganizations(
    request: DispatchableRequest,
    assessment: InventoryAssessment,
  ): Promise<string[]> {
    const existing = await this.prisma.bloodRequestDistribution.findMany({
      where: { requestId: request.id },
      select: { organizationId: true },
    });
    const alreadyRouted = new Set(existing.map((d) => d.organizationId));

    for (const [organizationId, compatibleUnits] of assessment.compatibleUnitsByOrganization) {
      await this.prisma.bloodRequestDistribution.upsert({
        where: { requestId_organizationId: { requestId: request.id, organizationId } },
        create: { requestId: request.id, organizationId, compatibleUnits },
        update: { compatibleUnits },
      });
    }

    return [...assessment.compatibleUnitsByOrganization.keys()].filter(
      (id) => !alreadyRouted.has(id),
    );
  }

  private async alertOrganizations(
    request: DispatchableRequest,
    assessment: InventoryAssessment,
    organizationIds: readonly string[],
  ): Promise<void> {
    const members = await this.orgAccess.listMembersWithPermission(organizationIds, 'MANAGE_REQUESTS');
    const where = request.hospitalName ? `${request.hospitalName}, ${request.city}` : request.city;

    for (const [organizationId, userIds] of members) {
      const units = assessment.compatibleUnitsByOrganization.get(organizationId) ?? 0;
      const stockNote =
        units > 0
          ? `You hold ${units} compatible unit(s).`
          : 'You hold no compatible stock; nearby donors are being alerted.';
      for (const userId of userIds) {
        await this.notifications.notifyUser({
          userId,
          type: NotificationType.REQUEST_ROUTED,
          title: `${request.urgency} request: ${request.unitsRequired} unit(s) ${bloodLabel(request.bloodGroup)}`,
          message: `Needed at ${where}. ${stockNote}`,
          referenceId: request.id,
        });
      }
    }
  }

  /** Returns the number of donors newly alerted. */
  private async alertDonors(request: DispatchableRequest, radiusKm: number): Promise<number> {
    const donors = await this.matching.findEligibleDonors(request, { radiusKm });
    if (donors.length === 0) {
      return 0;
    }

    const existing = await this.prisma.donorRequestResponse.findMany({
      where: { requestId: request.id, donorId: { in: donors.map((d) => d.donorId) } },
      select: { donorId: true },
    });
    const alreadyAlerted = new Set(existing.map((r) => r.donorId));
    const fresh = donors.filter((d) => !alreadyAlerted.has(d.donorId));

    await this.prisma.donorRequestResponse.createMany({
      data: fresh.map((d) => ({
        requestId: request.id,
        donorId: d.donorId,
        status: DonorResponseStatus.NOTIFIED,
      })),
      skipDuplicates: true,
    });

    let notified = 0;
    for (const donor of fresh) {
      const distance = donor.distanceKm !== null ? ` (${Math.round(donor.distanceKm)} km away)` : '';
      const sent = await this.notifications.notifyUser({
        userId: donor.userId,
        type: NotificationType.DONOR_REQUEST_ALERT,
        title: `${bloodLabel(request.bloodGroup)} blood needed nearby`,
        message: `${request.unitsRequired} unit(s) needed in ${request.city}${distance}. Tap to respond if you can donate.`,
        referenceId: request.id,
      });
      if (sent) notified += 1;
    }
    return notified;
  }

  private async recordOutcome(request: DispatchableRequest, result: DispatchResult): Promise<void> {
    const firstDispatch = request.dispatchedAt === null;
    await this.prisma.bloodRequest.update({
      where: { id: request.id },
      data: {
        inventoryMatch: result.inventoryMatch,
        ...(firstDispatch ? { dispatchedAt: new Date() } : {}),
      },
    });

    if (!firstDispatch && result.distributedOrgCount === 0 && result.notifiedDonorCount === 0) {
      return;
    }

    const summary = this.describeOutcome(result);
    await this.prisma.bloodRequestUpdate.create({
      // Timeline entries need an author; system entries are filed under the requester, like the creation entry.
      data: {
        requestId: request.id,
        authorId: request.requesterId,
        authorName: 'RedHope',
        authorRole: UserRole.USER,
        title: firstDispatch ? 'Request dispatched' : 'Request re-dispatched',
        message: summary,
        statusSnapshot: request.status,
      },
    });

    if (firstDispatch) {
      await this.notifications.notifyUser({
        userId: request.requesterId,
        type: NotificationType.REQUEST_UPDATE,
        title: 'Your blood request is live',
        message: summary,
        referenceId: request.id,
      });
    }
  }

  private describeOutcome(result: DispatchResult): string {
    const banks = `Sent to ${result.distributedOrgCount} nearby blood bank(s)`;
    const stock: Record<InventoryAssessment['status'], string> = {
      [InventoryMatchStatus.AVAILABLE]: `holding ${result.totalCompatibleUnits} compatible unit(s)`,
      [InventoryMatchStatus.PARTIAL]: `holding only ${result.totalCompatibleUnits} compatible unit(s)`,
      [InventoryMatchStatus.UNAVAILABLE]: 'with no compatible stock',
    };
    const donors =
      result.notifiedDonorCount > 0
        ? ` ${result.notifiedDonorCount} nearby donor(s) were alerted.`
        : result.inventoryMatch === InventoryMatchStatus.AVAILABLE
          ? ''
          : ' No eligible donors were found nearby yet.';
    return `${banks} ${stock[result.inventoryMatch]}.${donors}`;
  }
}
