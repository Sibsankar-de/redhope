import { Injectable } from '@nestjs/common';
import {
  AiLlmProvider,
  type LlmChatMessage,
  type LlmToolDefinition,
} from '../providers/ai-llm.provider.js';
import {
  buildFallbackReply,
  renderKnownFacts,
  renderTraceForReply,
  serializeStepForModel,
} from './agent-trace.js';
import type {
  AgentFinalizer,
  AgentRunInput,
  AgentRunResult,
  AgentStopReason,
  AgentTool,
  AgentToolStep,
  AgentTrace,
} from './agent.types.js';
import { recoverToolCalls } from './textual-tool-calls.js';
import { ToolExecutor } from './tool-executor.js';

export const MAX_PLANNING_ITERATIONS = 5;
export const MAX_TOOL_CALLS_PER_ITERATION = 4;
const PLANNER_MAX_TOKENS = 800;

function toDefinition<TCtx>(tool: AgentTool<TCtx>): LlmToolDefinition {
  const access = tool.effect === 'write' ? ' [CHANGES DATA: requires user confirmation]' : '';
  return {
    name: tool.name,
    description: `${tool.description}${access}`,
    parameters: tool.inputSchema,
  };
}

/**
 * Jyoti's agent loop.
 *
 * Planning stage: the model iteratively calls tools (bounded by
 * MAX_PLANNING_ITERATIONS) until it signals it has what it needs.
 * End stage: the collected trace is handed to a finalizer, which produces the
 * user-facing answer in the caller's delivery mode (text, streamed text, voice).
 */
@Injectable()
export class JyotiAgentRunner {
  constructor(private readonly llm: AiLlmProvider) {}

  async run<TCtx, TOut>(
    input: AgentRunInput<TCtx>,
    finalize: AgentFinalizer<TOut>,
  ): Promise<AgentRunResult<TOut>> {
    const executor = new ToolExecutor(
      input.tools,
      input.context,
      input.approvedActions,
      input.knownFacts,
    );
    const definitions = executor.availableTools.map(toDefinition);
    const toolNames = new Set(definitions.map((d) => d.name));
    const knownFacts = renderKnownFacts(input.knownFacts);
    const messages: LlmChatMessage[] = [
      { role: 'system', content: [input.plannerPrompt, knownFacts].join('\n\n') },
      ...input.history,
      { role: 'user', content: input.userMessage },
    ];
    const steps: AgentToolStep[] = [];
    let stopReason: AgentStopReason = 'max_iterations';

    for (let iteration = 0; iteration < MAX_PLANNING_ITERATIONS; iteration++) {
      const completion = await this.llm.completeWithTools({
        messages,
        tools: definitions,
        maxTokens: PLANNER_MAX_TOKENS,
      });
      if (!completion) {
        stopReason =
          iteration === 0 ? 'planner_unavailable' : 'planner_interrupted';
        break;
      }
      // Some models write calls as text instead of using native tool calling.
      const toolCalls =
        completion.toolCalls.length > 0
          ? completion.toolCalls
          : recoverToolCalls(completion.content ?? '', toolNames);
      if (toolCalls.length === 0) {
        stopReason = 'ready';
        break;
      }

      messages.push({
        role: 'assistant',
        content: completion.toolCalls.length > 0 ? completion.content : null,
        toolCalls,
      });

      // Sequential on purpose: write actions must apply in the order the model chose.
      for (const [index, call] of toolCalls.entries()) {
        if (index >= MAX_TOOL_CALLS_PER_ITERATION) {
          messages.push({
            role: 'tool',
            toolCallId: call.id,
            content: JSON.stringify({
              status: 'failed',
              error: `Skipped: at most ${MAX_TOOL_CALLS_PER_ITERATION} tool calls per step.`,
            }),
          });
          continue;
        }
        const step = await executor.execute(call, input.onStepStart);
        steps.push(step);
        if (!step.fromMemory) {
          input.onStep?.(step);
        }
        messages.push({
          role: 'tool',
          toolCallId: call.id,
          content: serializeStepForModel(step),
        });
      }
    }

    const trace: AgentTrace = {
      steps,
      pendingActions: executor.pendingActions,
      stopReason,
      facts: executor.facts,
    };

    const output = await finalize(
      {
        systemPrompt: [
          input.replyPrompt,
          knownFacts,
          '[Actions taken this turn]',
          renderTraceForReply(trace),
        ].join('\n\n'),
        messages: [
          ...input.history,
          { role: 'user', content: input.userMessage },
        ],
        language: input.language,
        fallbackText: buildFallbackReply(trace),
      },
      trace,
    );

    return { ...trace, output };
  }
}
