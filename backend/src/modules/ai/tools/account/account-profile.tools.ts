import { NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import type { DonationsService } from '../../../donations/donations.service.js';
import type { NotificationsService } from '../../../notifications/notifications.service.js';
import type { UsersService } from '../../../users/users.service.js';
import type {
  AccountAgentContext,
  AgentTool,
} from '../../agent/agent.types.js';
import { defineTool } from '../../agent/define-tool.js';
import { requireAccountUserId } from './require-account.js';

export interface AccountProfileToolDeps {
  users: UsersService;
  donations: DonationsService;
  notifications: NotificationsService;
}

export function createAccountProfileTools<TCtx extends AccountAgentContext>(
  deps: AccountProfileToolDeps,
): AgentTool<TCtx>[] {
  const loadDonorSummary = async (userId: string) => {
    try {
      const donor = await deps.donations.getMyMilestonesAndEligibility(userId);
      return {
        bloodGroup: donor.bloodGroup,
        isAvailable: donor.isAvailable,
        lastDonationDate: donor.lastDonationDate,
        totalDonations: donor.totalDonations,
        eligibility: donor.eligibility,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        return null;
      }
      throw error;
    }
  };

  return [
    defineTool({
      name: 'get_my_profile',
      reusable: true,
      description:
        "Get the signed-in person's own profile (name, phone, age, gender, saved location) and donor status (blood group, availability, donation eligibility). Use it to personalize answers or prefill request details.",
      effect: 'read',
      actionLabel: () => 'Checking your profile',
      intent: 'GUIDANCE',
      navigationTarget: 'profile',
      parameters: z.strictObject({}),
      execute: async (_args, ctx: TCtx) => {
        const userId = requireAccountUserId(ctx);
        const [profile, donor] = await Promise.all([
          deps.users.getProfile(userId),
          loadDonorSummary(userId),
        ]);
        return {
          name: profile.name,
          phone: profile.phone,
          age: profile.age,
          gender: profile.gender,
          city: profile.city,
          district: profile.district,
          state: profile.state,
          address: profile.address,
          hasSavedCoordinates:
            profile.latitude !== null && profile.longitude !== null,
          donor,
        };
      },
    }),
    defineTool({
      name: 'list_my_notifications',
      description: "List the signed-in person's most recent notifications.",
      effect: 'read',
      actionLabel: () => 'Checking your notifications',
      navigationTarget: 'notifications',
      parameters: z.strictObject({
        unreadOnly: z.boolean().default(true),
        limit: z.number().int().min(1).max(10).default(5),
      }),
      execute: async (args, ctx: TCtx) => {
        const result = await deps.notifications.listForUser(
          requireAccountUserId(ctx),
          { page: 1, limit: args.limit, unreadOnly: args.unreadOnly },
        );
        return {
          unreadCount: result.unreadCount,
          notifications: result.items.map((n) => ({
            title: n.title,
            message: n.message,
            isRead: n.isRead,
            createdAt: n.createdAt,
          })),
        };
      },
    }),
  ];
}
