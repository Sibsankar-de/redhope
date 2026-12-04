import { z } from 'zod';
import { bloodGroupSchema } from '../../../../common/schemas/common.schemas.js';
import {
  BloodRequestStatus,
  RequestUrgency,
} from '../../../../generated/prisma/client.js';
import type { RequestsService } from '../../../requests/requests.service.js';
import type {
  AccountAgentContext,
  AgentTool,
} from '../../agent/agent.types.js';
import { defineTool } from '../../agent/define-tool.js';
import { requireAccountUserId } from './require-account.js';

type MyRequest = Awaited<ReturnType<RequestsService['getMyRequest']>>;

function summarizeRequest(request: MyRequest) {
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
    shareCode: request.shareCode,
    createdAt: request.createdAt,
    responses: request.responses.map((r) => ({
      organization: r.organization.name,
      organizationPhone: r.organization.phone,
      status: r.status,
      unitsOffered: r.unitsOffered,
      message: r.message,
    })),
  };
}

const requestStatusSchema = z.enum([
  BloodRequestStatus.OPEN,
  BloodRequestStatus.ACCEPTED,
  BloodRequestStatus.PARTIALLY_FULFILLED,
  BloodRequestStatus.FULFILLED,
  BloodRequestStatus.CANCELLED,
]);

export function createAccountRequestTools<TCtx extends AccountAgentContext>(
  requests: RequestsService,
): AgentTool<TCtx>[] {
  return [
    defineTool({
      name: 'list_my_blood_requests',
      description:
        "List the signed-in person's own blood requests with status and responses from organizations.",
      effect: 'read',
      actionLabel: () => 'Checking your blood requests',
      navigationTarget: 'requests',
      parameters: z.strictObject({
        status: requestStatusSchema.optional(),
        limit: z.number().int().min(1).max(10).default(5),
      }),
      execute: async (args, ctx: TCtx) => {
        const result = await requests.listMyRequests(requireAccountUserId(ctx), {
          page: 1,
          limit: args.limit,
          status: args.status,
        });
        return { total: result.total, requests: result.items.map(summarizeRequest) };
      },
    }),
    defineTool({
      name: 'get_my_blood_request',
      description:
        "Get one of the signed-in person's own blood requests by id, including organization responses.",
      effect: 'read',
      actionLabel: () => 'Checking your blood request',
      navigationTarget: 'requests',
      parameters: z.strictObject({ requestId: z.string().trim().min(1) }),
      execute: async (args, ctx: TCtx) =>
        summarizeRequest(
          await requests.getMyRequest(requireAccountUserId(ctx), args.requestId),
        ),
    }),
    defineTool({
      name: 'create_blood_request',
      description:
        'Create an emergency blood request on behalf of the signed-in person; it is then sent to nearby verified blood banks and matching donors. Every required field must come from the person or their profile; never guess.',
      effect: 'write',
      actionLabel: (args) => `Preparing a blood request for ${args.unitsRequired} unit(s) in ${args.city}`,
      intent: 'CREATE_REQUEST',
      navigationTarget: 'requests',
      parameters: z.strictObject({
        patientName: z.string().trim().min(2).max(120),
        bloodGroup: bloodGroupSchema,
        unitsRequired: z.number().int().min(1).max(50),
        urgency: z
          .enum([RequestUrgency.CRITICAL, RequestUrgency.HIGH, RequestUrgency.NORMAL])
          .default(RequestUrgency.HIGH),
        hospitalName: z.string().trim().max(160).optional(),
        address: z.string().trim().min(3).max(255),
        city: z.string().trim().min(1).max(100),
        state: z.string().trim().min(1).max(100),
        contactPhone: z.string().trim().min(6).max(30),
        notes: z.string().trim().max(1000).optional(),
        targetOrganizationId: z
          .string()
          .trim()
          .min(1)
          .optional()
          .describe('Only an organization id returned by find_nearby_blood_banks.'),
      }),
      execute: async (args, ctx: TCtx) => {
        const created = await requests.createRequest(requireAccountUserId(ctx), args);
        return {
          id: created.id,
          status: created.status,
          bloodGroup: created.bloodGroup,
          unitsRequired: created.unitsRequired,
          urgency: created.urgency,
          city: created.city,
          shareCode: created.shareCode,
        };
      },
    }),
    defineTool({
      name: 'cancel_my_blood_request',
      description: "Cancel one of the signed-in person's own open blood requests.",
      effect: 'write',
      actionLabel: () => 'Cancelling your blood request',
      navigationTarget: 'requests',
      parameters: z.strictObject({ requestId: z.string().trim().min(1) }),
      execute: async (args, ctx: TCtx) => {
        const cancelled = await requests.cancelMyRequest(
          requireAccountUserId(ctx),
          args.requestId,
        );
        return { id: cancelled.id, status: cancelled.status };
      },
    }),
  ];
}
