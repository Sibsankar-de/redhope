import { Module } from '@nestjs/common';
import { CampaignsModule } from '../campaigns/campaigns.module.js';
import { CampsModule } from '../camps/camps.module.js';
import { DonationsModule } from '../donations/donations.module.js';
import { InventoryModule } from '../inventory/inventory.module.js';
import { NearbyModule } from '../nearby/nearby.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { RequestsModule } from '../requests/requests.module.js';
import { UsersModule } from '../users/users.module.js';
import { AgentConversationRepository } from './agent/agent-conversation.repository.js';
import { JyotiAgentRunner } from './agent/jyoti-agent.runner.js';
import { TextReplyService } from './agent/text-reply.service.js';
import { AiOrgController } from './ai-org.controller.js';
import { AiController } from './ai.controller.js';
import { JyotiOrgAgentService } from './jyoti-org-agent.service.js';
import { JyotiOrgService } from './jyoti-org.service.js';
import { JyotiUserAgentService } from './jyoti-user-agent.service.js';
import { JyotiUserService } from './jyoti-user.service.js';
import { AiLlmProvider } from './providers/ai-llm.provider.js';
import { JyotiToolsets } from './tools/jyoti-toolsets.js';
import { VoiceReplyService } from './voice/voice-reply.service.js';

@Module({
  imports: [
    RequestsModule,
    NearbyModule,
    UsersModule,
    DonationsModule,
    NotificationsModule,
    CampsModule,
    CampaignsModule,
    InventoryModule,
  ],
  controllers: [AiController, AiOrgController],
  providers: [
    AiLlmProvider,
    JyotiUserService,
    JyotiOrgService,
    JyotiAgentRunner,
    JyotiToolsets,
    AgentConversationRepository,
    TextReplyService,
    VoiceReplyService,
    JyotiUserAgentService,
    JyotiOrgAgentService,
  ],
  exports: [AiLlmProvider, JyotiAgentRunner, JyotiToolsets, VoiceReplyService],
})
export class AiModule {}
