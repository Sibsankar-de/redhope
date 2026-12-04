import { describe, expect, it } from 'vitest';
import { isToolCallPayload, parseTextualToolCalls, recoverToolCalls } from './textual-tool-calls.js';

describe('textual tool calls', () => {
  it('recognizes the shapes models use when they write tool calls as text', () => {
    const expected = [{ name: 'find_nearby_donation_camps', arguments: { city: 'Mumbai', radiusKm: 100 } }];
    for (const text of [
      '{"tool":"find_nearby_donation_camps","arguments":{"city":"Mumbai","radiusKm":100}}',
      '```json\n{"name":"find_nearby_donation_camps","parameters":{"city":"Mumbai","radiusKm":100}}\n```',
      '<tool_call>{"name":"find_nearby_donation_camps","arguments":"{\\"city\\":\\"Mumbai\\",\\"radiusKm\\":100}"}</tool_call>',
      '{"type":"function","function":{"name":"find_nearby_donation_camps","arguments":{"city":"Mumbai","radiusKm":100}}}',
    ]) {
      expect(parseTextualToolCalls(text)).toEqual(expected);
    }
  });

  it('leaves real answers alone, including ones that mention JSON', () => {
    expect(isToolCallPayload('There are 3 camps in Mumbai this week.')).toBe(false);
    expect(isToolCallPayload('Use this format: {"tool":"x","arguments":{}}')).toBe(false);
    expect(isToolCallPayload('{"camps": 3}')).toBe(false);
    expect(isToolCallPayload('READY')).toBe(false);
  });

  it('recovers only calls to tools the agent actually has', () => {
    const text = '[{"tool":"find_nearby_donation_camps","arguments":{"city":"Pune"}},{"tool":"drop_tables","arguments":{}}]';
    const calls = recoverToolCalls(text, new Set(['find_nearby_donation_camps']));
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ name: 'find_nearby_donation_camps', arguments: '{"city":"Pune"}' });
  });
});
