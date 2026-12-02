import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Public } from '../../common/auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { idParamSchema } from '../../common/schemas/common.schemas.js';
import { JyotiUserService } from './jyoti-user.service.js';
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
  constructor(private readonly jyotiUserService: JyotiUserService) {}

  @Public()
  @Post('faq')
  answerFaq(@Body({ schema: faqQuerySchema }) dto: FaqQueryDto) {
    return this.jyotiUserService.answerFaq(dto);
  }

  @Post('chat')
  chat(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: chatSchema }) dto: ChatDto,
  ) {
    return this.jyotiUserService.chat(user.id, dto);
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
