import { Injectable } from '@nestjs/common';
import {
  AiMessageRole,
  PhoneCallStatus,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  buildConversationContext,
  HISTORY_MESSAGE_LIMIT,
  toJsonValue,
  type AssistantTurnMetadata,
  type ConversationContext,
} from '../ai/agent/conversation-context.js';

export interface PhoneCallSessionState {
  id: string;
  callSid: string;
  callerPhone: string;
  userId: string | null;
  language: string;
  city: string | null;
  state: string | null;
}

const SESSION_SELECT = {
  id: true,
  callSid: true,
  callerPhone: true,
  userId: true,
  language: true,
  city: true,
  state: true,
} as const;

@Injectable()
export class PhoneCallSessionRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Idempotent per CallSid, since Twilio may retry the incoming-call webhook. */
  open(input: {
    callSid: string;
    callerPhone: string;
    userId: string | null;
    city: string | null;
    state: string | null;
  }): Promise<PhoneCallSessionState> {
    return this.prisma.phoneCallSession.upsert({
      where: { callSid: input.callSid },
      create: input,
      update: {},
      select: SESSION_SELECT,
    });
  }

  /** Returns the session only if it belongs to `callerPhone` and is still live. */
  findActive(callSid: string, callerPhone: string): Promise<PhoneCallSessionState | null> {
    return this.prisma.phoneCallSession.findFirst({
      where: { callSid, callerPhone, status: PhoneCallStatus.IN_PROGRESS },
      select: SESSION_SELECT,
    });
  }

  async loadContext(sessionId: string): Promise<ConversationContext> {
    const recent = await this.prisma.phoneCallTurn.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
      take: HISTORY_MESSAGE_LIMIT,
      select: { role: true, content: true, metadata: true },
    });
    return buildConversationContext(recent);
  }

  async appendCallerTurn(sessionId: string, content: string): Promise<void> {
    await this.prisma.phoneCallTurn.create({
      data: { sessionId, role: AiMessageRole.USER, content },
    });
  }

  async appendAgentTurn(
    sessionId: string,
    content: string,
    metadata: AssistantTurnMetadata,
  ): Promise<void> {
    await this.prisma.phoneCallTurn.create({
      data: {
        sessionId,
        role: AiMessageRole.ASSISTANT,
        content,
        metadata: toJsonValue(metadata),
      },
    });
  }

  async linkUser(sessionId: string, userId: string): Promise<void> {
    await this.prisma.phoneCallSession.update({
      where: { id: sessionId },
      data: { userId },
    });
  }

  async saveLocation(sessionId: string, city: string, state: string | null): Promise<void> {
    await this.prisma.phoneCallSession.update({
      where: { id: sessionId },
      data: { city, state },
    });
  }

  async markCompleted(callSid: string): Promise<void> {
    await this.prisma.phoneCallSession.updateMany({
      where: { callSid },
      data: { status: PhoneCallStatus.COMPLETED },
    });
  }
}
