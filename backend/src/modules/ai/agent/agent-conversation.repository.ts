import { Injectable, NotFoundException } from '@nestjs/common';
import { AiAudience, AiMessageRole } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import {
  buildConversationContext,
  HISTORY_MESSAGE_LIMIT,
  toJsonValue,
  type AssistantTurnMetadata,
  type ConversationContext,
} from './conversation-context.js';

/**
 * Identifies whose conversations may be touched. Every query includes all
 * three fields so a user conversation can never be read through the
 * organization assistant (or another organization's), and vice versa.
 */
export interface ConversationScope {
  userId: string;
  audience: AiAudience;
  organizationId: string | null;
}

export interface ConversationRoom {
  id: string;
  title: string;
}

@Injectable()
export class AgentConversationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async resolve(
    scope: ConversationScope,
    conversationId: string | undefined,
    language: string,
    createTitle: () => Promise<string>,
  ): Promise<ConversationRoom> {
    if (conversationId) {
      const existing = await this.prisma.aiConversation.findFirst({
        where: { id: conversationId, ...scope },
        select: { id: true, title: true },
      });
      if (!existing) {
        throw new NotFoundException('AI conversation not found');
      }
      return { id: existing.id, title: existing.title ?? 'Untitled chat' };
    }

    const title = await createTitle();
    const created = await this.prisma.aiConversation.create({
      data: { ...scope, language, title },
      select: { id: true, title: true },
    });
    return { id: created.id, title: created.title ?? title };
  }

  /** Must be called before the new user message is stored. */
  async loadContext(conversationId: string): Promise<ConversationContext> {
    const recent = await this.prisma.aiMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: HISTORY_MESSAGE_LIMIT,
      select: { role: true, content: true, metadata: true },
    });
    return buildConversationContext(recent);
  }

  async appendUserMessage(
    conversationId: string,
    content: string,
    language: string,
  ): Promise<void> {
    await this.prisma.aiMessage.create({
      data: { conversationId, role: AiMessageRole.USER, content, language },
    });
  }

  async appendAssistantMessage(
    conversationId: string,
    message: AssistantTurnMetadata & {
      content: string;
      intent: string;
      language: string;
    },
  ): Promise<string> {
    const { content, intent, language, ...metadata } = message;
    const saved = await this.prisma.aiMessage.create({
      data: {
        conversationId,
        role: AiMessageRole.ASSISTANT,
        content,
        intent,
        language,
        metadata: toJsonValue(metadata),
      },
      select: { id: true },
    });
    await this.prisma.aiConversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date(), language },
    });
    return saved.id;
  }
}
