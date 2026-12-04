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
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import {
  CurrentUser,
  Public,
  Roles,
} from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { idParamSchema } from '../../common/schemas/common.schemas.js';
import { UserRole } from '../../generated/prisma/client.js';
import { JyotiUserAgentService } from './jyoti-user-agent.service.js';
import { JyotiUserService } from './jyoti-user.service.js';
import { openSseStream, runSseStream } from './sse-response.js';
import {
  campRecommendationsQuerySchema,
  chatSchema,
  conversationalCreateRequestSchema,
  extractRequestSchema,
  faqQuerySchema,
  languageSchema,
  listConversationsQuerySchema,
  naturalSearchSchema,
  type CampRecommendationsQuery,
  type ChatDto,
  type ConversationalCreateRequestDto,
  type ExtractRequestDto,
  type FaqQueryDto,
  type ListConversationsQuery,
  type NaturalSearchDto,
} from './schemas/ai.schemas.js';

@Controller('api/v1/ai')
export class AiController {
  constructor(
    private readonly jyotiUserService: JyotiUserService,
    private readonly jyotiUserAgent: JyotiUserAgentService,
  ) {}

  @Public()
  @Post('faq')
  answerFaq(@Body({ schema: faqQuerySchema }) dto: FaqQueryDto) {
    return this.jyotiUserService.answerFaq(dto);
  }

  @Roles(UserRole.USER)
  @Post('chat')
  chat(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: chatSchema }) dto: ChatDto,
  ) {
    return this.jyotiUserAgent.chat(user, dto);
  }

  /** Server-sent events: `room`, then `action` / `delta` events, then `done` or `error`. */
  @Roles(UserRole.USER)
  @Post('chat/stream')
  async chatStream(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: chatSchema }) dto: ChatDto,
    @Res() res: Response,
  ) {
    const room = await this.jyotiUserAgent.openRoom(user, dto);
    const emit = openSseStream(res);
    emit('room', { conversationId: room.id, title: room.title });
    await runSseStream(res, emit, () =>
      this.jyotiUserAgent.streamReply(room, user, dto, emit),
    );
  }

  @Roles(UserRole.USER)
  @Post('voice-chat')
  voiceChat(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: chatSchema }) dto: ChatDto,
  ) {
    return this.jyotiUserAgent.voiceChat(user, dto);
  }

  @Roles(UserRole.USER)
  @Post('voice-chat/stream')
  async voiceChatStream(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: chatSchema }) dto: ChatDto,
    @Res() res: Response,
  ) {
    const { chatResult, audioResponse } =
      await this.jyotiUserAgent.voiceChatStream(user, dto);

    res.setHeader('X-Conversation-Id', chatResult.conversationId);
    res.setHeader('X-Message-Id', chatResult.messageId);
    res.setHeader(
      'X-Reply-Text',
      Buffer.from(chatResult.reply, 'utf8').toString('base64'),
    );
    res.setHeader('X-Intent', chatResult.intent);
    if (chatResult.navigationTarget) {
      res.setHeader('X-Navigation-Target', chatResult.navigationTarget);
    }

    if (audioResponse?.body) {
      const contentType =
        audioResponse.headers.get('content-type') ?? 'audio/mpeg';
      res.setHeader('Content-Type', contentType);
      await pipeline(
        Readable.fromWeb(
          audioResponse.body as import('node:stream/web').ReadableStream,
        ),
        res,
      );
      return;
    }

    res.status(204).end();
  }

  @Get('conversations')
  listConversations(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: listConversationsQuerySchema })
    query: ListConversationsQuery,
  ) {
    return this.jyotiUserService.listConversations(user.id, query);
  }

  @Get('conversations/:id')
  getConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.jyotiUserService.getConversation(user.id, id);
  }

  @Delete('conversations/:id')
  deleteConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', { schema: idParamSchema }) id: string,
  ) {
    return this.jyotiUserService.deleteConversation(user.id, id);
  }

  @Post('search')
  naturalLanguageSearch(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: naturalSearchSchema }) dto: NaturalSearchDto,
  ) {
    return this.jyotiUserService.naturalLanguageSearch(dto, user.id);
  }

  @Post('requests/extract')
  extractRequestDetails(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: extractRequestSchema }) dto: ExtractRequestDto,
  ) {
    return this.jyotiUserService.extractRequestDetails(user.id, dto);
  }

  @Post('requests/create')
  createRequestFromText(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: conversationalCreateRequestSchema })
    dto: ConversationalCreateRequestDto,
  ) {
    return this.jyotiUserService.createRequestFromText(user.id, dto);
  }

  @Get('recommendations/camps')
  getRecommendedCamps(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: campRecommendationsQuerySchema })
    query: CampRecommendationsQuery,
  ) {
    return this.jyotiUserService.getRecommendedCamps(user.id, query);
  }

  @Get('guidance')
  getUserGuidance(
    @CurrentUser() user: AuthenticatedUser,
    @Query('language', { schema: languageSchema.optional() })
    language?: string,
  ) {
    return this.jyotiUserService.getUserGuidance(user.id, language);
  }
}
