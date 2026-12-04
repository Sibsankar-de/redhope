import { HttpException, Logger } from '@nestjs/common';
import type { LlmToolCall } from '../providers/ai-llm.provider.js';
import type {
  AgentTool,
  AgentToolStep,
  PendingAgentAction,
  SessionFact,
} from './agent.types.js';
import { canonicalJson } from './canonical-json.js';

const INTERNAL_TOOL_ERROR = 'The action failed due to an internal error.';
const GENERIC_ACTION_LABEL = 'Working on your request';

function actionKey(tool: string, args: unknown): string {
  return `${tool}:${canonicalJson(args)}`;
}

function parseArguments(raw: string): { ok: true; value: unknown } | { ok: false } {
  if (raw.trim().length === 0) {
    return { ok: true, value: {} };
  }
  try {
    return { ok: true, value: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false };
  }
}

/**
 * Executes the model's tool calls for one agent run, bound to a single
 * server-built context. It enforces three invariants:
 * - only tools available to this context can run;
 * - arguments must pass the tool's strict schema;
 * - a write tool runs only if the user was shown exactly these arguments on
 *   the previous turn (an approved action), and at most once per run.
 * Any other write call is turned into a pending action for the user to confirm.
 *
 * It also keeps the conversation's memory of reusable results: a repeated
 * reusable call is answered from memory without running, and any successful
 * write clears the memory since it may have changed what was remembered.
 */
export class ToolExecutor<TCtx> {
  private readonly logger = new Logger(ToolExecutor.name);
  private readonly toolsByName: ReadonlyMap<string, AgentTool<TCtx>>;
  private readonly approvedKeys: ReadonlySet<string>;
  private readonly executedKeys = new Set<string>();
  private readonly pending = new Map<string, PendingAgentAction>();
  private readonly memory: Map<string, SessionFact>;

  constructor(
    tools: readonly AgentTool<TCtx>[],
    private readonly context: TCtx,
    approvedActions: readonly PendingAgentAction[],
    knownFacts: readonly SessionFact[] = [],
  ) {
    this.memory = new Map(knownFacts.map((fact) => [actionKey(fact.tool, fact.args), fact]));
    this.toolsByName = new Map(
      tools.filter((tool) => tool.isAvailable(context)).map((tool) => [tool.name, tool]),
    );
    this.approvedKeys = new Set(
      approvedActions.map((action) => actionKey(action.tool, action.args)),
    );
  }

  get availableTools(): AgentTool<TCtx>[] {
    return [...this.toolsByName.values()];
  }

  get pendingActions(): PendingAgentAction[] {
    return [...this.pending.values()];
  }

  /** Memory to carry into the next turn. */
  get facts(): SessionFact[] {
    return [...this.memory.values()];
  }

  /** `onStart` fires once the call is valid, before it runs or is held for confirmation. */
  async execute(
    call: LlmToolCall,
    onStart?: (start: { id: string; label: string }) => void,
  ): Promise<AgentToolStep> {
    const tool = this.toolsByName.get(call.name);
    if (!tool) {
      return {
        id: call.id,
        tool: call.name,
        label: GENERIC_ACTION_LABEL,
        effect: 'read',
        status: 'failed',
        args: null,
        error: `Unknown or unavailable tool "${call.name}".`,
      };
    }

    const base = {
      id: call.id,
      label: GENERIC_ACTION_LABEL,
      tool: tool.name,
      effect: tool.effect,
      intent: tool.intent,
      navigationTarget: tool.navigationTarget,
    };

    const rawArgs = parseArguments(call.arguments);
    if (!rawArgs.ok) {
      return { ...base, status: 'failed', args: null, error: 'Arguments were not valid JSON.' };
    }

    const prepared = tool.prepare(rawArgs.value);
    if (!prepared.ok) {
      return { ...base, status: 'failed', args: rawArgs.value, error: `Invalid arguments: ${prepared.error}` };
    }

    const { args, label } = prepared.call;
    const step = { ...base, label };

    const remembered = tool.reusable ? this.memory.get(actionKey(tool.name, args)) : undefined;
    if (remembered) {
      return { ...step, status: 'success', args, output: remembered.output, fromMemory: true };
    }

    onStart?.({ id: call.id, label });
    if (tool.effect === 'write') {
      const key = actionKey(tool.name, args);
      if (this.executedKeys.has(key)) {
        return { ...step, status: 'failed', args, error: 'This action was already performed in this turn.' };
      }
      if (!this.approvedKeys.has(key)) {
        this.pending.set(key, { tool: tool.name, args });
        return {
          ...step,
          status: 'awaiting_confirmation',
          args,
          output: {
            notExecuted: true,
            reason: 'Requires explicit user confirmation of these exact details.',
          },
        };
      }
      this.executedKeys.add(key);
    }

    try {
      const output = await prepared.call.run(this.context);
      if (tool.effect === 'write') {
        this.memory.clear();
      } else if (tool.reusable) {
        this.memory.set(actionKey(tool.name, args), {
          tool: tool.name,
          args,
          output,
          recordedAt: new Date().toISOString(),
        });
      }
      return { ...step, status: 'success', args, output };
    } catch (error) {
      if (error instanceof HttpException) {
        return { ...step, status: 'failed', args, error: error.message };
      }
      this.logger.error(
        `Agent tool "${tool.name}" failed unexpectedly`,
        error instanceof Error ? error.stack : String(error),
      );
      return { ...step, status: 'failed', args, error: INTERNAL_TOOL_ERROR };
    }
  }
}
