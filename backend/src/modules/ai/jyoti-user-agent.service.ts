import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/auth/auth.types.js';
import { AiAudience } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { actionFinished, actionStarted } from './agent/agent-action-events.js';
import {
  AgentConversationRepository,
  type ConversationRoom,
} from './agent/agent-conversation.repository.js';
import {
  buildUserPlannerPrompt,
  USER_REPLY_PROMPT,
} from './agent/agent-prompts.js';
import {
  primaryIntent,
  primaryNavigationTarget,
  toStoredTrace,
} from './agent/agent-trace.js';
import type {
  AccountAgentContext,
  AgentFinalizer,
  AgentRunInput,
  AgentRunResult,
  AgentTrace,
} from './agent/agent.types.js';
import { JyotiAgentRunner } from './agent/jyoti-agent.runner.js';
import { TextReplyService } from './agent/text-reply.service.js';
import { getDisclaimer } from './domain/jyoti-knowledge.js';
import type { ChatDto } from './schemas/ai.schemas.js';
import { JyotiToolsets } from './tools/jyoti-toolsets.js';
import { VoiceReplyService } from './voice/voice-reply.service.js';

const CONFIRMATION_SUGGESTIONS = ['Yes, confirm', 'No, cancel'];
const CHAT_ERROR_MESSAGE = 'Something went wrong. Try again.';

export type UserChatEmitter = (event: string, data: unknown) => void;

export interface UserAgentChatResult {
  conversationId: string;
  messageId: string;
  reply: string;
  intent: string;
  language: string;
  navigationTarget: string | null;
  suggestions: string[];
  data: {
    actions: Array<{ label: string; status: string }>;
    /** True when the reply previews an action that runs only if the user confirms. */
    awaitingConfirmation: boolean;
  };
  disclaimer: string;
}

type RunHooks = Pick<AgentRunInput<AccountAgentContext>, 'onStepStart' | 'onStep'>;

@Injectable()
export class JyotiUserAgentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conversations: AgentConversationRepository,
    private readonly agent: JyotiAgentRunner,
    private readonly toolsets: JyotiToolsets,
    private readonly textReplies: TextReplyService,
    private readonly voiceReplies: VoiceReplyService,
  ) {}

  /** Resolves (or creates) the user's own conversation; fails before any response is sent. */
  openRoom(user: AuthenticatedUser, dto: ChatDto): Promise<ConversationRoom> {
    return this.conversations.resolve(
      { userId: user.id, audience: AiAudience.USER, organizationId: null },
      dto.conversationId,
      dto.language ?? 'en',
      async () => dto.message.slice(0, 80),
    );
  }

  async chat(user: AuthenticatedUser, dto: ChatDto): Promise<UserAgentChatResult> {
    const room = await this.openRoom(user, dto);
    const run = await this.run(room, user, dto, async (reply) => ({
      text: await this.textReplies.reply(reply),
    }));
    return this.complete(room, dto, run, run.output.text);
  }

  async voiceChat(user: AuthenticatedUser, dto: ChatDto) {
    const room = await this.openRoom(user, dto);
    const run = await this.run(room, user, dto, (reply) => this.voiceReplies.reply(reply));
    const result = await this.complete(room, dto, run, run.output.text);
    return {
      ...result,
      audioBase64: run.output.audioBase64,
      audioMimeType: run.output.audioMimeType,
    };
  }

  async voiceChatStream(user: AuthenticatedUser, dto: ChatDto) {
    const room = await this.openRoom(user, dto);
    const run = await this.run(room, user, dto, (reply) => this.voiceReplies.replyStream(reply));
    const chatResult = await this.complete(room, dto, run, run.output.text);
    return { chatResult, audioResponse: run.output.audio };
  }

  /**
   * Streams one turn as server-sent events: `action` (label + status of each
   * step, never tool details), `delta` (reply text), then `done` or `error`.
   */
  async streamReply(
    room: ConversationRoom,
    user: AuthenticatedUser,
    dto: ChatDto,
    emit: UserChatEmitter,
  ): Promise<void> {
    const run = await this.run(
      room,
      user,
      dto,
      (reply) => this.textReplies.replyStream(reply, (text) => emit('delta', { text })),
      {
        onStepStart: (start) => emit('action', actionStarted(start)),
        onStep: (step) => emit('action', actionFinished(step)),
      },
    );

    if (!run.output.ok) {
      const language = dto.language ?? 'en';
      const messageId = await this.conversations.appendAssistantMessage(room.id, {
        content: CHAT_ERROR_MESSAGE,
        intent: primaryIntent(run.steps, 'GENERAL'),
        language,
        isError: true,
        errorDetail: run.output.error,
        // The user never saw the previews, so none of them may be confirmed next turn.
        agent: { ...toStoredTrace(run), pendingActions: [] },
      });
      emit('error', { conversationId: room.id, messageId, message: CHAT_ERROR_MESSAGE });
      return;
    }

    const result = await this.complete(room, dto, run, run.output.text);
    emit('done', {
      conversationId: result.conversationId,
      messageId: result.messageId,
      intent: result.intent,
      navigationTarget: result.navigationTarget,
      suggestions: result.suggestions,
      awaitingConfirmation: result.data.awaitingConfirmation,
      disclaimer: result.disclaimer,
    });
  }

  private async run<TOut>(
    room: ConversationRoom,
    user: AuthenticatedUser,
    dto: ChatDto,
    finalize: AgentFinalizer<TOut>,
    hooks: RunHooks = {},
  ): Promise<AgentRunResult<TOut>> {
    const language = dto.language ?? 'en';
    const { history, pendingActions, facts } = await this.conversations.loadContext(room.id);
    await this.conversations.appendUserMessage(room.id, dto.message, language);

    const profile = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { name: true, city: true, latitude: true, longitude: true },
    });
    const hasClientCoordinates =
      dto.latitude !== undefined && dto.longitude !== undefined;
    const context: AccountAgentContext = {
      account: { userId: user.id },
      location: {
        latitude: hasClientCoordinates ? dto.latitude : profile.latitude,
        longitude: hasClientCoordinates ? dto.longitude : profile.longitude,
        city: dto.city ?? profile.city,
      },
    };

    return this.agent.run(
      {
        context,
        tools: this.toolsets.account<AccountAgentContext>(),
        plannerPrompt: buildUserPlannerPrompt({
          name: profile.name,
          location: context.location,
          currentScreen: dto.userContext?.currentScreen,
          pendingActions,
        }),
        replyPrompt: USER_REPLY_PROMPT,
        history,
        userMessage: dto.message,
        language,
        approvedActions: pendingActions,
        knownFacts: facts,
        ...hooks,
      },
      finalize,
    );
  }

  /** Persists the assistant reply and builds the response contract. */
  private async complete(
    room: ConversationRoom,
    dto: ChatDto,
    run: AgentTrace,
    reply: string,
  ): Promise<UserAgentChatResult> {
    const language = dto.language ?? 'en';
    const intent = primaryIntent(run.steps, 'GENERAL');
    const messageId = await this.conversations.appendAssistantMessage(room.id, {
      content: reply,
      intent,
      language,
      isError: false,
      agent: toStoredTrace(run),
    });

    return {
      conversationId: room.id,
      messageId,
      reply,
      intent,
      language,
      navigationTarget: primaryNavigationTarget(run.steps),
      suggestions: run.pendingActions.length > 0 ? CONFIRMATION_SUGGESTIONS : [],
      data: {
        actions: run.steps
          .filter((step) => !step.fromMemory)
          .map(({ label, status }) => ({ label, status })),
        awaitingConfirmation: run.pendingActions.length > 0,
      },
      disclaimer: getDisclaimer(language),
    };
  }
}
