import { describe, expect, it, vi } from 'vitest';
import type { AiLlmProvider } from '../providers/ai-llm.provider.js';
import { TextReplyService } from './text-reply.service.js';

const input = {
  systemPrompt: 'Answer',
  messages: [{ role: 'user' as const, content: 'Camps in Mumbai?' }],
  language: 'en',
  fallbackText: 'Sorry, I could not complete that right now.',
};
const PAYLOAD = '{"tool":"find_nearby_donation_camps","arguments":{"city":"Mumbai"}}';

function serviceWith(llm: Partial<AiLlmProvider>) {
  return new TextReplyService(llm as AiLlmProvider);
}

describe('TextReplyService', () => {
  it('retries once with a strict rule when the reply is a tool call, then falls back', async () => {
    const generateChat = vi.fn().mockResolvedValueOnce(PAYLOAD).mockResolvedValueOnce('There are 2 camps in Mumbai.');
    await expect(serviceWith({ generateChat }).reply(input)).resolves.toBe('There are 2 camps in Mumbai.');
    expect(generateChat.mock.calls[1]![0].systemPrompt).toContain('previous attempt was rejected');

    const alwaysPayload = vi.fn().mockResolvedValue(PAYLOAD);
    await expect(serviceWith({ generateChat: alwaysPayload }).reply(input)).resolves.toBe(input.fallbackText);
  });

  it('streams ordinary text as it arrives', async () => {
    const streamText = vi.fn(async function* () {
      yield 'There are ';
      yield '2 camps.';
    });
    const deltas: string[] = [];
    const result = await serviceWith({ streamText }).replyStream(input, (t) => deltas.push(t));
    expect(deltas).toEqual(['There are ', '2 camps.']);
    expect(result).toEqual({ ok: true, text: 'There are 2 camps.' });
  });

  it('never streams a tool-call payload; it sends a regenerated answer instead', async () => {
    const streamText = vi.fn(async function* () {
      yield '{"tool":"find_nearby_donation_camps",';
      yield '"arguments":{"city":"Mumbai"}}';
    });
    const generateChat = vi.fn().mockResolvedValue('I found 2 camps in Mumbai.');
    const deltas: string[] = [];

    const result = await serviceWith({ streamText, generateChat }).replyStream(input, (t) => deltas.push(t));

    expect(deltas).toEqual(['I found 2 camps in Mumbai.']);
    expect(deltas.join('')).not.toContain('"tool"');
    expect(result).toEqual({ ok: true, text: 'I found 2 camps in Mumbai.' });
  });

  it('releases held-back text that turns out to be a normal answer', async () => {
    const streamText = vi.fn(async function* () {
      yield '**2 camps** found';
    });
    const deltas: string[] = [];
    await serviceWith({ streamText }).replyStream(input, (t) => deltas.push(t));
    expect(deltas).toEqual(['**2 camps** found']);
  });
});
