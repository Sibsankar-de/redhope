import { Module } from '@nestjs/common';
import { RequestsModule } from '../requests/requests.module.js';
import { AiOrgController } from './ai-org.controller.js';
import { AiController } from './ai.controller.js';
import { JyotiOrgService } from './jyoti-org.service.js';
import { JyotiUserService } from './jyoti-user.service.js';
import { AiLlmProvider } from './providers/ai-llm.provider.js';

@Module({
  imports: [RequestsModule],
  controllers: [AiController, AiOrgController],
  providers: [AiLlmProvider, JyotiUserService, JyotiOrgService],
})
export class AiModule {}
