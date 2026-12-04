import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { AiAudience } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  OrganizationAccessService,
  type ResolvedOrganizationAccess,
} from '../organizations/organization-access.service.js';
import {
  AgentConversationRepository,
  type ConversationRoom,
} from './agent/agent-conversation.repository.js';
import {
  buildOrgPlannerPrompt,
  buildOrgReplyPrompt,
} from './agent/agent-prompts.js';
import { actionFinished, actionStarted } from './agent/agent-action-events.js';
import { primaryIntent, toStoredTrace } from './agent/agent-trace.js';
import { JyotiAgentRunner } from './agent/jyoti-agent.runner.js';
import { TextReplyService } from './agent/text-reply.service.js';
import { getDisclaimer } from './domain/jyoti-knowledge.js';
import { AiLlmProvider } from './providers/ai-llm.provider.js';
import type { OrgChatDto } from './schemas/ai.schemas.js';
import type { OrgAgentContext } from './tools/org/org-agent.context.js';
import { JyotiToolsets } from './tools/jyoti-toolsets.js';

const CHAT_ERROR_MESSAGE = 'Something went wrong. Try again.';

export type OrgChatEmitter = (event: string, data: unknown) => void;

export interface OrgChatRoom extends ConversationRoom {
  language: string;
  actor: AuthenticatedUser;
  access: ResolvedOrganizationAccess;
}

@Injectable()
export class JyotiOrgAgentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgAccess: OrganizationAccessService,
    private readonly conversations: AgentConversationRepository,
    private readonly agent: JyotiAgentRunner,
    private readonly toolsets: JyotiToolsets,
    private readonly textReplies: TextReplyService,
    private readonly llm: AiLlmProvider,
  ) {}

  /** Authorizes the actor and resolves the room before any response is streamed. */
  async openRoom(actor: AuthenticatedUser, dto: OrgChatDto): Promise<OrgChatRoom> {
    const access = await this.orgAccess.resolveForUser(actor.id, 'VIEW_REPORTS');
    const language = dto.language ?? 'en';
    const room = await this.conversations.resolve(
      {
        userId: actor.id,
        audience: AiAudience.ORGANIZATION,
        organizationId: access.organization.id,
      },
      dto.conversationId,
      language,
      () => this.llm.generateTitle(dto.message),
    );
    return { ...room, language, actor, access };
  }

  async streamReply(
    room: OrgChatRoom,
    userMessage: string,
    emit: OrgChatEmitter,
  ): Promise<void> {
    const { history, pendingActions, facts } = await this.conversations.loadContext(room.id);
    await this.conversations.appendUserMessage(room.id, userMessage, room.language);

    const coordinates = await this.prisma.organization.findUniqueOrThrow({
      where: { id: room.access.organization.id },
      select: { latitude: true, longitude: true },
    });
    const context: OrgAgentContext = {
      actor: room.actor,
      access: room.access,
      location: { ...coordinates, city: room.access.organization.city },
    };

    const run = await this.agent.run(
      {
        context,
        tools: this.toolsets.organization,
        plannerPrompt: buildOrgPlannerPrompt({
          organizationName: room.access.organization.name,
          staffRole: room.access.staffRole,
          permissions: room.access.permissions,
          location: context.location,
          pendingActions,
        }),
        replyPrompt: buildOrgReplyPrompt(room.access.organization.name),
        history,
        userMessage,
        language: room.language,
        approvedActions: pendingActions,
        knownFacts: facts,
        onStepStart: (start) => emit('action', actionStarted(start)),
        onStep: (step) => emit('action', actionFinished(step)),
      },
      (reply) =>
        this.textReplies.replyStream(reply, (text) => emit('delta', { text })),
    );

    const intent = primaryIntent(run.steps, 'ORG_OVERVIEW');

    if (!run.output.ok) {
      const messageId = await this.conversations.appendAssistantMessage(room.id, {
        content: CHAT_ERROR_MESSAGE,
        intent,
        language: room.language,
        isError: true,
        errorDetail: run.output.error,
        // The user never saw the previews, so none of them may be confirmed next turn.
        agent: { ...toStoredTrace(run), pendingActions: [] },
      });
      emit('error', {
        messageId,
        conversationId: room.id,
        title: room.title,
        isError: true,
        message: CHAT_ERROR_MESSAGE,
      });
      return;
    }

    const messageId = await this.conversations.appendAssistantMessage(room.id, {
      content: run.output.text,
      intent,
      language: room.language,
      isError: false,
      agent: toStoredTrace(run),
    });
    emit('done', {
      messageId,
      conversationId: room.id,
      title: room.title,
      intent,
      isError: false,
      awaitingConfirmation: run.pendingActions.length > 0,
      disclaimer: getDisclaimer(room.language),
    });
  }
}
