import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { CallAudioStore } from './call-audio.store.js';
import { CallTurnCoordinator } from './call-turn.coordinator.js';
import { CallerAccountService } from './caller-account.service.js';
import { PhoneCallAgentService } from './phone-call-agent.service.js';
import { PhoneCallSessionRepository } from './phone-call-session.repository.js';
import { TelephonyController } from './telephony.controller.js';
import { TwilioWebhookGuard } from './twilio/twilio-webhook.guard.js';

@Module({
  imports: [AiModule],
  controllers: [TelephonyController],
  providers: [
    TwilioWebhookGuard,
    CallAudioStore,
    CallTurnCoordinator,
    CallerAccountService,
    PhoneCallSessionRepository,
    PhoneCallAgentService,
  ],
})
export class TelephonyModule {}
