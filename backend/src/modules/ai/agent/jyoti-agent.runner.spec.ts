import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { AiLlmProvider, LlmToolCompletion } from '../providers/ai-llm.provider.js';
import type { AgentReplyInput, AgentTrace } from './agent.types.js';
import { defineTool } from './define-tool.js';
import {
  JyotiAgentRunner,
  MAX_PLANNING_ITERATIONS,
  MAX_TOOL_CALLS_PER_ITERATION,
} from './jyoti-agent.runner.js';

const lookup = defineTool({
  name: 'lookup',
  description: 'Look something up',
  effect: 'read',
  actionLabel: () => 'Working',
  parameters: z.strictObject({ q: z.string() }),
  execute: async (args: { q: string }, ctx: { userId: string }) => ({ found: args.q, for: ctx.userId }),
});

function runnerWith(completions: Array<LlmToolCompletion | null>) {
  const completeWithTools = vi.fn();
  for (const c of completions) completeWithTools.mockResolvedValueOnce(c);
  completeWithTools.mockResolvedValue({ content: 'READY', toolCalls: [] });
  const llm = { completeWithTools } as unknown as AiLlmProvider;
  return { runner: new JyotiAgentRunner(llm), completeWithTools };
}

const baseInput = {
  context: { userId: 'u1' },
  tools: [lookup],
  plannerPrompt: 'PLAN',
  replyPrompt: 'REPLY',
  history: [{ role: 'assistant' as const, content: 'Earlier reply' }],
  userMessage: 'Find O+',
  language: 'en',
  approvedActions: [],
  knownFacts: [],
};

const call = (id: string, q: string) => ({ id, name: 'lookup', arguments: JSON.stringify({ q }) });

describe('JyotiAgentRunner', () => {
  it('plans with tools, feeds results back, then finalizes with the trace', async () => {
    const { runner, completeWithTools } = runnerWith([
      { content: null, toolCalls: [call('t1', 'O+')] },
      { content: 'READY', toolCalls: [] },
    ]);
    const finalize = vi.fn(async (reply: AgentReplyInput, trace: AgentTrace) => ({ reply, trace }));
    const onStep = vi.fn();

    const result = await runner.run({ ...baseInput, onStep }, finalize);

    expect(result.stopReason).toBe('ready');
    expect(result.steps).toHaveLength(1);
    expect(result.steps[0]).toMatchObject({ status: 'success', output: { found: 'O+', for: 'u1' } });
    expect(onStep).toHaveBeenCalledTimes(1);

    const secondCall = completeWithTools.mock.calls[1]![0];
    expect(secondCall.messages.at(-1)).toEqual({
      role: 'tool',
      toolCallId: 't1',
      content: JSON.stringify({ status: 'success', result: { found: 'O+', for: 'u1' } }),
    });
    expect(secondCall.tools.map((t: { name: string }) => t.name)).toEqual(['lookup']);

    const reply = result.output.reply;
    expect(reply.systemPrompt).toContain('REPLY');
    expect(reply.systemPrompt).toContain('lookup — SUCCESS');
    expect(reply.messages).toEqual([
      { role: 'assistant', content: 'Earlier reply' },
      { role: 'user', content: 'Find O+' },
    ]);
  });

  it('finalizes with a fallback when the planner is unavailable', async () => {
    const { runner } = runnerWith([null]);
    const result = await runner.run(baseInput, async (reply) => reply.fallbackText);
    expect(result.stopReason).toBe('planner_unavailable');
    expect(result.output).toContain('temporarily unavailable');
  });

  it('stops after the maximum number of planning iterations', async () => {
    const looping = Array.from({ length: MAX_PLANNING_ITERATIONS + 2 }, (_, i) => ({
      content: null,
      toolCalls: [call(`t${i}`, 'again')],
    }));
    const { runner, completeWithTools } = runnerWith(looping);
    const result = await runner.run(baseInput, async () => 'done');
    expect(result.stopReason).toBe('max_iterations');
    expect(completeWithTools).toHaveBeenCalledTimes(MAX_PLANNING_ITERATIONS);
  });

  it('answers every tool call but skips those beyond the per-step cap', async () => {
    const calls = Array.from({ length: MAX_TOOL_CALLS_PER_ITERATION + 2 }, (_, i) => call(`t${i}`, `q${i}`));
    const { runner, completeWithTools } = runnerWith([{ content: null, toolCalls: calls }]);
    const result = await runner.run(baseInput, async () => 'done');
    expect(result.steps).toHaveLength(MAX_TOOL_CALLS_PER_ITERATION);
    const toolMessages = completeWithTools.mock.calls[1]![0].messages.filter(
      (m: { role: string }) => m.role === 'tool',
    );
    expect(toolMessages).toHaveLength(calls.length);
  });
  it('runs a tool call the model wrote as text instead of showing it, and reports progress by label', async () => {
    const { runner } = runnerWith([
      { content: '{"tool":"lookup","arguments":{"q":"Mumbai"}}', toolCalls: [] },
      { content: 'READY', toolCalls: [] },
    ]);
    const starts: unknown[] = [];

    const result = await runner.run(
      { ...baseInput, onStepStart: (start) => starts.push(start) },
      async () => 'done',
    );

    expect(result.steps).toHaveLength(1);
    expect(result.steps[0]).toMatchObject({ tool: 'lookup', label: 'Working', status: 'success', output: { found: 'Mumbai' } });
    expect(starts).toEqual([{ id: result.steps[0]!.id, label: 'Working' }]);
  });

  it('does not treat text naming an unknown tool as an action', async () => {
    const { runner } = runnerWith([{ content: '{"tool":"drop_tables","arguments":{}}', toolCalls: [] }]);
    const result = await runner.run(baseInput, async () => 'done');
    expect(result.steps).toEqual([]);
    expect(result.stopReason).toBe('ready');
  });
  it('gives the planner and the reply remembered facts and hides memory hits from progress events', async () => {
    const remembered = defineTool({
      name: 'profile',
      description: 'profile',
      effect: 'read',
      reusable: true,
      actionLabel: () => 'Checking your profile',
      parameters: z.strictObject({}),
      execute: async () => ({ name: 'fresh fetch' }),
    });
    const fact = { tool: 'profile', args: {}, output: { name: 'Asha' }, recordedAt: new Date().toISOString() };
    const { runner, completeWithTools } = runnerWith([
      { content: null, toolCalls: [{ id: 'p1', name: 'profile', arguments: '{}' }] },
      { content: 'READY', toolCalls: [] },
    ]);
    const onStep = vi.fn();
    const onStepStart = vi.fn();

    const result = await runner.run(
      { ...baseInput, tools: [remembered], knownFacts: [fact], onStep, onStepStart },
      async (reply) => reply.systemPrompt,
    );

    expect(completeWithTools.mock.calls[0]![0].messages[0].content).toContain('{"name":"Asha"}');
    expect(result.output).toContain('[Already known in this conversation]');
    expect(result.steps[0]).toMatchObject({ fromMemory: true, output: { name: 'Asha' } });
    expect(onStep).not.toHaveBeenCalled();
    expect(onStepStart).not.toHaveBeenCalled();
    expect(result.facts).toEqual([fact]);
  });
});
