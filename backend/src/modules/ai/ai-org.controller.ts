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
  constructor(private readonly jyotiOrgService: JyotiOrgService) {}

  @Post('chat')
  async streamChat(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: orgChatSchema }) dto: OrgChatDto,
    @Res() res: Response,
  ) {
    const room = await this.jyotiOrgService.prepareChatRoom(user.id, dto);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const emit = (event: string, data: unknown) => {
      if (res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    emit('room', {
      conversationId: room.conversationId,
      title: room.title,
    });

    try {
      await this.jyotiOrgService.streamChatResponse(
        user.id,
        room,
        dto.message,
        emit,
      );
    } catch (error) {
      emit('error', {
        message:
          error instanceof Error
            ? error.message
            : 'Unable to stream response.',
      });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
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
