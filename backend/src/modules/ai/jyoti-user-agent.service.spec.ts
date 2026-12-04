import { describe, expect, it, vi } from 'vitest';
import { AiAudience, UserRole } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import type { AgentConversationRepository } from './agent/agent-conversation.repository.js';
import type { AgentFinalizer, AgentRunInput, AgentTrace } from './agent/agent.types.js';
import type { JyotiAgentRunner } from './agent/jyoti-agent.runner.js';
import type { TextReplyService } from './agent/text-reply.service.js';
import { JyotiUserAgentService } from './jyoti-user-agent.service.js';
import type { JyotiToolsets } from './tools/jyoti-toolsets.js';
import type { VoiceReplyService } from './voice/voice-reply.service.js';

const user = { id: 'user-1', email: 'u@x.in', role: UserRole.USER, isActive: true };
const pending = [{ tool: 'create_blood_request', args: { unitsRequired: 2 } }];

function setup(trace: AgentTrace) {
  const conversations = {
    resolve: vi.fn().mockResolvedValue({ id: 'conv-1', title: 'Need blood' }),
    loadContext: vi.fn().mockResolvedValue({ history: [], pendingActions: pending }),
    appendUserMessage: vi.fn(),
    appendAssistantMessage: vi.fn().mockResolvedValue('msg-2'),
  };
  const run = vi.fn(async (input: AgentRunInput<unknown>, finalize: AgentFinalizer<unknown>) => ({
    ...trace,
    output: await finalize(
      { systemPrompt: 's', messages: [], language: input.language, fallbackText: 'fb' },
      trace,
    ),
  }));
  const prisma = {
    user: {
      findUniqueOrThrow: vi.fn().mockResolvedValue({ name: 'Ravi', city: 'Kolkata', latitude: 22.5, longitude: 88.3 }),
    },
  };
  const voice = {
    reply: vi.fn().mockResolvedValue({ text: 'Spoken', audioBase64: 'AAA', audioMimeType: 'audio/mpeg' }),
  };
  const service = new JyotiUserAgentService(
    prisma as unknown as PrismaService,
    conversations as unknown as AgentConversationRepository,
    { run } as unknown as JyotiAgentRunner,
    { account: () => [] } as unknown as JyotiToolsets,
    { reply: vi.fn().mockResolvedValue('Written') } as unknown as TextReplyService,
    voice as unknown as VoiceReplyService,
  );
  return { service, conversations, run, voice };
}

const awaitingTrace: AgentTrace = {
  stopReason: 'ready',
  facts: [],
  pendingActions: [{ tool: 'create_blood_request', args: { unitsRequired: 3 } }],
  steps: [
    {
      id: 'call-1',
      tool: 'create_blood_request',
      label: 'Preparing a blood request',
      effect: 'write',
      status: 'awaiting_confirmation',
      args: { unitsRequired: 3 },
      intent: 'CREATE_REQUEST',
      navigationTarget: 'requests',
    },
  ],
};

describe('JyotiUserAgentService', () => {
  it('binds the agent to the authenticated user and their own conversations', async () => {
    const { service, conversations, run } = setup(awaitingTrace);

    const res = await service.chat(user, { message: 'Need 3 units O+', conversationId: 'conv-1', language: 'en' });

    expect(conversations.resolve).toHaveBeenCalledWith(
      { userId: 'user-1', audience: AiAudience.USER, organizationId: null },
      'conv-1',
      'en',
      expect.any(Function),
    );
    const input = run.mock.calls[0]![0];
    expect(input.context).toEqual({
      account: { userId: 'user-1' },
      location: { latitude: 22.5, longitude: 88.3, city: 'Kolkata' },
    });
    expect(input.approvedActions).toBe(pending);
    expect(res).toMatchObject({
      reply: 'Written',
      intent: 'CREATE_REQUEST',
      navigationTarget: 'requests',
      suggestions: ['Yes, confirm', 'No, cancel'],
      messageId: 'msg-2',
    });
    expect(conversations.appendAssistantMessage).toHaveBeenCalledWith(
      'conv-1',
      expect.objectContaining({
        content: 'Written',
        isError: false,
        agent: expect.objectContaining({ pendingActions: awaitingTrace.pendingActions }),
      }),
    );
  });

  it('uses client coordinates only when both are provided', async () => {
    const { service, run } = setup(awaitingTrace);
    await service.chat(user, { message: 'blood banks near me', latitude: 19.07 });
    expect(run.mock.calls[0]![0].context).toMatchObject({ location: { latitude: 22.5, longitude: 88.3 } });
  });

  it('answers voice chat through the LLM + TTS reply', async () => {
    const { service, voice } = setup({ ...awaitingTrace, steps: [], pendingActions: [] });
    const res = await service.voiceChat(user, { message: 'Hello' });
    expect(voice.reply).toHaveBeenCalledTimes(1);
    expect(res).toMatchObject({ reply: 'Spoken', audioBase64: 'AAA', intent: 'GENERAL', suggestions: [] });
  });
  it('streams actions as label and status only, then the reply and a done event', async () => {
    const { service, conversations, run } = setup(awaitingTrace);
    const replyStream = vi.fn(async (_reply: unknown, onDelta: (t: string) => void) => {
      onDelta('Please confirm');
      return { ok: true as const, text: 'Please confirm' };
    });
    (service as unknown as { textReplies: { replyStream: typeof replyStream } }).textReplies.replyStream = replyStream;
    run.mockImplementationOnce(async (input: AgentRunInput<unknown>, finalize: AgentFinalizer<unknown>) => {
      input.onStepStart?.({ id: 'call-1', label: 'Preparing a blood request' });
      input.onStep?.(awaitingTrace.steps[0]!);
      return {
        ...awaitingTrace,
        output: await finalize({ systemPrompt: 's', messages: [], language: 'en', fallbackText: 'fb' }, awaitingTrace),
      };
    });
    const events: Array<[string, unknown]> = [];

    const room = await service.openRoom(user, { message: 'Need 3 units O+' });
    await service.streamReply(room, user, { message: 'Need 3 units O+' }, (e, d) => events.push([e, d]));

    expect(events.map(([e]) => e)).toEqual(['action', 'action', 'delta', 'done']);
    expect(events[0]![1]).toEqual({ id: 'call-1', label: 'Preparing a blood request', status: 'running' });
    expect(events[1]![1]).toEqual({ id: 'call-1', label: 'Preparing a blood request', status: 'needs_confirmation' });
    expect(JSON.stringify(events)).not.toContain('create_blood_request');
    expect(conversations.appendAssistantMessage).toHaveBeenCalledWith('conv-1', expect.objectContaining({ content: 'Please confirm' }));
  });
});
