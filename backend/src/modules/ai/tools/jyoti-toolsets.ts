import { Injectable } from '@nestjs/common';
import { CampaignsService } from '../../campaigns/campaigns.service.js';
import { CampsService } from '../../camps/camps.service.js';
import { DonationsService } from '../../donations/donations.service.js';
import { InventoryService } from '../../inventory/inventory.service.js';
import { NearbyService } from '../../nearby/nearby.service.js';
import { NotificationsService } from '../../notifications/notifications.service.js';
import { RequestsService } from '../../requests/requests.service.js';
import { UsersService } from '../../users/users.service.js';
import type { AccountAgentContext, AgentTool } from '../agent/agent.types.js';
import { JyotiOrgService } from '../jyoti-org.service.js';
import { createAccountCommunityTools } from './account/account-community.tools.js';
import { createAccountProfileTools } from './account/account-profile.tools.js';
import { createAccountRequestTools } from './account/account-request.tools.js';
import { createNearbyTools } from './nearby.tools.js';
import type { OrgAgentContext } from './org/org-agent.context.js';
import { createOrgTools } from './org/org.tools.js';
import { createPlatformHelpTools } from './platform-help.tools.js';

/**
 * Assembles the tool sets per audience. Account tools act only for
 * `ctx.account.userId`; organization tools only for `ctx.access.organization`.
 * The two sets never share a context type, so they cannot be mixed.
 */
@Injectable()
export class JyotiToolsets {
  readonly organization: readonly AgentTool<OrgAgentContext>[];

  constructor(
    private readonly nearby: NearbyService,
    private readonly users: UsersService,
    private readonly donations: DonationsService,
    private readonly notifications: NotificationsService,
    private readonly requests: RequestsService,
    private readonly camps: CampsService,
    private readonly campaigns: CampaignsService,
    inventory: InventoryService,
    insights: JyotiOrgService,
  ) {
    this.organization = [
      ...createOrgTools({ insights, requests, inventory, camps }),
      ...createNearbyTools<OrgAgentContext>(nearby),
    ];
  }

  /** Tools for anyone acting as (or about to become) a single platform user. */
  account<TCtx extends AccountAgentContext>(): AgentTool<TCtx>[] {
    return [
      ...createNearbyTools<TCtx>(this.nearby),
      ...createPlatformHelpTools<TCtx>(),
      ...createAccountProfileTools<TCtx>({
        users: this.users,
        donations: this.donations,
        notifications: this.notifications,
      }),
      ...createAccountRequestTools<TCtx>(this.requests),
      ...createAccountCommunityTools<TCtx>({
        camps: this.camps,
        campaigns: this.campaigns,
      }),
    ];
  }
}
