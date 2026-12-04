import { describe, expect, it } from 'vitest';
import { AiMessageRole } from '../../../generated/prisma/client.js';
import { buildConversationContext } from './conversation-context.js';

const pending = { agent: { pendingActions: [{ tool: 'create_blood_request', args: { units: 2 } }] } };

describe('buildConversationContext', () => {
  it('carries pending actions only from the latest assistant turn', () => {
    const ctx = buildConversationContext([
      { role: AiMessageRole.ASSISTANT, content: 'Confirm 2 units?', metadata: { isError: false, ...pending } },
      { role: AiMessageRole.USER, content: 'Need 2 units', metadata: null },
    ]);
    expect(ctx.pendingActions).toEqual([{ tool: 'create_blood_request', args: { units: 2 } }]);
    expect(ctx.history).toEqual([
      { role: 'user', content: 'Need 2 units' },
      { role: 'assistant', content: 'Confirm 2 units?' },
    ]);
  });

  it('drops stale previews once a newer user message exists', () => {
    const ctx = buildConversationContext([
      { role: AiMessageRole.USER, content: 'something else', metadata: null },
      { role: AiMessageRole.ASSISTANT, content: 'Confirm?', metadata: pending },
    ]);
    expect(ctx.pendingActions).toEqual([]);
  });

  it('excludes error replies from the history', () => {
    const ctx = buildConversationContext([
      { role: AiMessageRole.ASSISTANT, content: 'Something went wrong', metadata: { isError: true } },
      { role: AiMessageRole.USER, content: 'Hi', metadata: null },
    ]);
    expect(ctx.history).toEqual([{ role: 'user', content: 'Hi' }]);
  });
  it('drops earlier replies that were raw tool calls', () => {
    const ctx = buildConversationContext([
      { role: AiMessageRole.ASSISTANT, content: '{"tool":"find_nearby_donation_camps","arguments":{"city":"Mumbai"}}', metadata: { isError: false } },
      { role: AiMessageRole.USER, content: 'Camps in Mumbai?', metadata: null },
    ]);
    expect(ctx.history).toEqual([{ role: 'user', content: 'Camps in Mumbai?' }]);
  });
  it('carries forward the newest remembered facts that have not expired', () => {
    const now = new Date('2026-12-05T10:00:00Z');
    const fresh = { tool: 'get_my_profile', args: {}, output: { name: 'Asha' }, recordedAt: '2026-12-05T09:50:00Z' };
    const stale = { tool: 'lookup_blood_donation_knowledge', args: { question: 'q' }, output: {}, recordedAt: '2026-12-05T09:00:00Z' };
    const older = { tool: 'get_my_profile', args: {}, output: { name: 'Old' }, recordedAt: '2026-12-05T09:55:00Z' };

    const ctx = buildConversationContext(
      [
        { role: AiMessageRole.USER, content: 'and camps?', metadata: null },
        { role: AiMessageRole.ASSISTANT, content: 'Hi Asha', metadata: { isError: false, agent: { pendingActions: [], facts: [fresh, stale] } } },
        { role: AiMessageRole.ASSISTANT, content: 'Earlier', metadata: { isError: false, agent: { pendingActions: [], facts: [older] } } },
      ],
      now,
    );

    expect(ctx.facts).toEqual([fresh]);
  });
});
