import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser, Roles } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { idParamSchema } from '../../common/schemas/common.schemas.js';
import { UserRole } from '../../generated/prisma/client.js';
import { JyotiOrgAgentService } from './jyoti-org-agent.service.js';
import { openSseStream, runSseStream } from './sse-response.js';
import { JyotiOrgService } from './jyoti-org.service.js';
import {
  languageSchema,
  listConversationsQuerySchema,
  orgChatSchema,
  orgQuerySchema,
  type ListConversationsQuery,
  type OrgChatDto,
  type OrgQueryDto,
} from './schemas/ai.schemas.js';

@Roles(UserRole.ORGANIZATION)
@Controller('api/v1/ai/organization')
export class AiOrgController {
  constructor(
    private readonly jyotiOrgService: JyotiOrgService,
    private readonly jyotiOrgAgent: JyotiOrgAgentService,
  ) {}

  @Post('chat')
  async streamChat(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: orgChatSchema }) dto: OrgChatDto,
    @Res() res: Response,
  ) {
    const room = await this.jyotiOrgAgent.openRoom(user, dto);
    const emit = openSseStream(res);
    emit('room', { conversationId: room.id, title: room.title });
    await runSseStream(res, emit, () =>
      this.jyotiOrgAgent.streamReply(room, dto.message, emit),
    );
  }

  @Get('conversations')
  listConversations(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: listConversationsQuerySchema })
    query: ListConversationsQuery,
  ) {
    return this.jyotiOrgService.listConversations(user.id, query);
  }

  @Get('conversations/:id')
  getConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.jyotiOrgService.getConversation(user.id, id);
  }

  @Delete('conversations/:id')
  deleteConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.jyotiOrgService.deleteConversation(user.id, id);
  }

  @Post('query')
  queryOrganization(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: orgQuerySchema }) dto: OrgQueryDto,
  ) {
    return this.jyotiOrgService.queryOrganization(user.id, dto);
  }

  @Get('insights/inventory')
  getInventoryInsights(
    @CurrentUser() user: AuthenticatedUser,
    @Query('language', { schema: languageSchema.optional() })
    language?: string,
  ) {
    return this.jyotiOrgService.getInventoryInsights(user.id, language);
  }

  @Get('insights/summary')
  getOperationalSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Query('language', { schema: languageSchema.optional() })
    language?: string,
  ) {
    return this.jyotiOrgService.getOperationalSummary(user.id, language);
  }
}
