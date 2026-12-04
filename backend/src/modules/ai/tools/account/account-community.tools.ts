import { z } from 'zod';
import type { CampaignsService } from '../../../campaigns/campaigns.service.js';
import type { CampsService } from '../../../camps/camps.service.js';
import type {
  AccountAgentContext,
  AgentTool,
} from '../../agent/agent.types.js';
import { defineTool } from '../../agent/define-tool.js';
import { requireAccountUserId } from './require-account.js';

export interface AccountCommunityToolDeps {
  camps: CampsService;
  campaigns: CampaignsService;
}

export function createAccountCommunityTools<TCtx extends AccountAgentContext>(
  deps: AccountCommunityToolDeps,
): AgentTool<TCtx>[] {
  return [
    defineTool({
      name: 'list_my_camp_registrations',
      description: "List the donation camps the signed-in person registered for.",
      effect: 'read',
      actionLabel: () => 'Checking your camp registrations',
      intent: 'CAMP_DISCOVERY',
      navigationTarget: 'community',
      parameters: z.strictObject({
        limit: z.number().int().min(1).max(10).default(5),
      }),
      execute: async (args, ctx: TCtx) => {
        const result = await deps.camps.listMyRegistrations(
          requireAccountUserId(ctx),
          { page: 1, limit: args.limit },
        );
        return {
          total: result.total,
          registrations: result.items.map((r) => ({
            campId: r.campId,
            status: r.status,
            campTitle: r.camp.title,
            city: r.camp.city,
            startTime: r.camp.startTime,
            organizer: r.camp.organization.name,
          })),
        };
      },
    }),
    defineTool({
      name: 'register_for_camp',
      description:
        'Register the signed-in person for a donation camp. Use only a camp id returned by find_nearby_donation_camps.',
      effect: 'write',
      actionLabel: () => 'Registering you for the donation camp',
      intent: 'CAMP_DISCOVERY',
      navigationTarget: 'community',
      parameters: z.strictObject({ campId: z.string().trim().min(1) }),
      execute: async (args, ctx: TCtx) => {
        const registration = await deps.camps.registerForCamp(
          requireAccountUserId(ctx),
          args.campId,
          {},
        );
        return { campId: registration.campId, status: registration.status };
      },
    }),
    defineTool({
      name: 'join_campaign',
      description:
        'Join an active community campaign on behalf of the signed-in person. Use only a campaign id returned by find_nearby_campaigns.',
      effect: 'write',
      actionLabel: () => 'Joining the campaign',
      intent: 'CAMP_DISCOVERY',
      navigationTarget: 'community',
      parameters: z.strictObject({ campaignId: z.string().trim().min(1) }),
      execute: async (args, ctx: TCtx) => {
        const participation = await deps.campaigns.joinCampaign(
          requireAccountUserId(ctx),
          args.campaignId,
        );
        return { campaignId: participation.campaignId, joinedAt: participation.joinedAt };
      },
    }),
  ];
}
