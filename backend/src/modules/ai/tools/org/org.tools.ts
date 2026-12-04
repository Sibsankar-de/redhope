import { z } from 'zod';
import { bloodGroupSchema } from '../../../../common/schemas/common.schemas.js';
import { RequestUrgency, ResponseStatus } from '../../../../generated/prisma/client.js';
import type { CampsService } from '../../../camps/camps.service.js';
import type { InventoryService } from '../../../inventory/inventory.service.js';
import type { RequestsService } from '../../../requests/requests.service.js';
import type { AgentTool } from '../../agent/agent.types.js';
import { defineTool } from '../../agent/define-tool.js';
import type { JyotiOrgService } from '../../jyoti-org.service.js';
import { hasOrgPermission, type OrgAgentContext } from './org-agent.context.js';

export interface OrgToolDeps {
  insights: JyotiOrgService;
  requests: RequestsService;
  inventory: InventoryService;
  camps: CampsService;
}

type ListedRequest = Awaited<ReturnType<RequestsService['listRequests']>>['items'][number];

function summarizeRequest(request: ListedRequest, organizationId: string) {
  const ours = request.responses.find((r) => r.organizationId === organizationId);
  return {
    id: request.id,
    patientName: request.patientName,
    bloodGroup: request.bloodGroup,
    unitsRequired: request.unitsRequired,
    unitsFulfilled: request.unitsFulfilled,
    urgency: request.urgency,
    status: request.status,
    hospitalName: request.hospitalName,
    city: request.city,
    contactPhone: request.contactPhone,
    createdAt: request.createdAt,
    distanceKm: request.distanceKm,
    ourResponse: ours
      ? { status: ours.status, unitsOffered: ours.unitsOffered }
      : null,
  };
}

const urgencySchema = z.enum([
  RequestUrgency.CRITICAL,
  RequestUrgency.HIGH,
  RequestUrgency.NORMAL,
]);

export function createOrgTools(deps: OrgToolDeps): AgentTool<OrgAgentContext>[] {
  return [
    defineTool({
      name: 'get_inventory_insights',
      description:
        "Get this organization's live blood inventory per blood group, shortage alerts against local open demand, and aging/expiry risks.",
      effect: 'read',
      actionLabel: () => 'Reviewing blood inventory',
      intent: 'ORG_INVENTORY_QUERY',
      isAvailable: hasOrgPermission('VIEW_REPORTS'),
      parameters: z.strictObject({}),
      execute: async (_args, ctx: OrgAgentContext) => {
        const { availabilitySummary, ...rest } =
          await deps.insights.computeInventoryInsights(ctx.access.organization);
        return {
          ...rest,
          availabilitySummary: {
            ...availabilitySummary,
            items: availabilitySummary.items.map((i) => ({
              bloodGroup: i.bloodGroup,
              unitsAvailable: i.unitsAvailable,
              status: i.status,
              updatedAt: i.updatedAt,
            })),
          },
        };
      },
    }),
    defineTool({
      name: 'get_operational_summary',
      description:
        "Get this organization's request, donation and camp metrics with recommended next steps.",
      effect: 'read',
      actionLabel: () => 'Summarizing operations',
      intent: 'ORG_OVERVIEW',
      isAvailable: hasOrgPermission('VIEW_REPORTS'),
      parameters: z.strictObject({}),
      execute: async (_args, ctx: OrgAgentContext) =>
        deps.insights.computeOperationalSummary(ctx.access.organization),
    }),
    defineTool({
      name: 'list_assigned_blood_requests',
      description:
        'List blood requests targeted at or distributed to this organization, most urgent first, with this organization\'s response status.',
      effect: 'read',
      actionLabel: () => 'Checking requests routed to you',
      intent: 'ORG_REQUEST_SUMMARY',
      isAvailable: hasOrgPermission('MANAGE_REQUESTS'),
      parameters: z.strictObject({
        bloodGroup: bloodGroupSchema.optional(),
        urgency: urgencySchema.optional(),
        limit: z.number().int().min(1).max(15).default(8),
      }),
      execute: async (args, ctx: OrgAgentContext) => {
        const result = await deps.requests.listRequests(
          {
            page: 1,
            limit: args.limit,
            radiusKm: 25,
            bloodGroup: args.bloodGroup,
            urgency: args.urgency,
            prioritize: true,
            assignedToMe: true,
          },
          ctx.actor,
        );
        return {
          total: result.total,
          requests: result.items.map((r) => summarizeRequest(r, ctx.access.organization.id)),
        };
      },
    }),
    defineTool({
      name: 'find_open_requests_nearby',
      description:
        "Find open blood requests near this organization's location (or a given city), most urgent first.",
      effect: 'read',
      actionLabel: () => 'Finding open requests nearby',
      intent: 'ORG_REQUEST_SUMMARY',
      isAvailable: hasOrgPermission('VIEW_REPORTS'),
      parameters: z.strictObject({
        city: z.string().trim().min(1).max(100).optional(),
        radiusKm: z.number().positive().max(200).default(25),
        bloodGroup: bloodGroupSchema.optional(),
        urgency: urgencySchema.optional(),
        limit: z.number().int().min(1).max(15).default(8),
      }),
      execute: async (args, ctx: OrgAgentContext) => {
        const useCoordinates =
          !args.city &&
          ctx.location.latitude != null &&
          ctx.location.longitude != null;
        const result = await deps.requests.discoverNearbyRequests({
          page: 1,
          limit: args.limit,
          radiusKm: args.radiusKm,
          status: 'OPEN',
          bloodGroup: args.bloodGroup,
          urgency: args.urgency,
          ...(useCoordinates
            ? { lat: ctx.location.latitude!, lng: ctx.location.longitude! }
            : { city: args.city ?? ctx.location.city ?? undefined }),
        });
        return {
          total: result.total,
          requests: result.items.map((r) => summarizeRequest(r, ctx.access.organization.id)),
        };
      },
    }),
    defineTool({
      name: 'respond_to_blood_request',
      description:
        'Record this organization\'s response to a blood request (accept, partially/fully fulfil, or reject) and notify the requester. Only verified organizations can respond. Use a request id from a request listing.',
      effect: 'write',
      actionLabel: () => 'Preparing your response to the request',
      intent: 'ORG_REQUEST_SUMMARY',
      isAvailable: hasOrgPermission('MANAGE_REQUESTS'),
      parameters: z.strictObject({
        requestId: z.string().trim().min(1),
        status: z.enum([
          ResponseStatus.ACCEPTED,
          ResponseStatus.PARTIALLY_FULFILLED,
          ResponseStatus.FULFILLED,
          ResponseStatus.REJECTED,
        ]),
        unitsOffered: z.number().int().min(0).max(50).default(0),
        message: z.string().trim().max(1000).optional(),
      }),
      execute: async ({ requestId, ...dto }, ctx: OrgAgentContext) =>
        deps.requests.respondToRequest(ctx.actor.id, requestId, dto),
    }),
    defineTool({
      name: 'update_blood_inventory',
      description:
        "Set this organization's available units for one blood group (absolute value, not a delta). Recorded in the inventory audit history.",
      effect: 'write',
      actionLabel: (args) => `Updating ${args.bloodGroup.replace('_POS', '+').replace('_NEG', '-')} stock`,
      intent: 'ORG_INVENTORY_QUERY',
      isAvailable: hasOrgPermission('MANAGE_INVENTORY'),
      parameters: z.strictObject({
        bloodGroup: bloodGroupSchema,
        unitsAvailable: z.number().int().min(0).max(100000),
        reason: z.string().trim().min(3).max(255).describe('Why the stock changed, for the audit log.'),
      }),
      execute: async ({ bloodGroup, ...dto }, ctx: OrgAgentContext) => {
        const updated = await deps.inventory.updateOrganizationInventory(
          ctx.access.organization.id,
          ctx.actor.id,
          bloodGroup,
          dto,
        );
        return {
          bloodGroup: updated.bloodGroup,
          unitsAvailable: updated.unitsAvailable,
          status: updated.status,
        };
      },
    }),
    defineTool({
      name: 'list_my_camps',
      description: "List this organization's upcoming and ongoing donation camps with registration counts.",
      effect: 'read',
      actionLabel: () => 'Checking your donation camps',
      intent: 'ORG_CAMP_SUMMARY',
      isAvailable: hasOrgPermission('VIEW_REPORTS'),
      parameters: z.strictObject({
        limit: z.number().int().min(1).max(15).default(8),
      }),
      execute: async (args, ctx: OrgAgentContext) => {
        const result = await deps.camps.discoverCamps({
          page: 1,
          limit: args.limit,
          radiusKm: 25,
          organizationId: ctx.access.organization.id,
        });
        return {
          total: result.total,
          camps: result.items.map((c) => ({
            id: c.id,
            title: c.title,
            venue: c.venueName,
            city: c.city,
            startTime: c.startTime,
            endTime: c.endTime,
            status: c.status,
            capacity: c.capacity,
            registrations: c._count.registrations,
          })),
        };
      },
    }),
  ];
}
