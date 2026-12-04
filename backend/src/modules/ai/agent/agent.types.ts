import type { NearbyLocationInput } from '../../nearby/nearby-origin.js';
import type { OrgAiIntent, UserAiIntent } from '../domain/nlp-extractor.js';
import type { LlmStreamMessage } from '../providers/ai-llm.provider.js';

export type AgentIntent = UserAiIntent | OrgAiIntent;

/**
 * - `read`: no side effects.
 * - `session`: changes only this conversation's own state (e.g. a remembered city).
 * - `write`: changes platform data; runs only after the user confirms a preview.
 */
export type ToolEffect = 'read' | 'session' | 'write';

/** Any agent context that knows where its principal is, for location-aware tools. */
export interface LocatedAgentContext {
  readonly location: NearbyLocationInput;
}

/**
 * A context acting for at most one platform user account. `userId` is set only
 * by the server (authenticated session, or a caller registered during the
 * call); account tools must scope every read and write to it.
 */
export interface AccountAgentContext extends LocatedAgentContext {
  readonly account: { userId: string | null };
}

export interface PreparedToolCall<TCtx> {
  /** Validated, normalized arguments (JSON-serializable). */
  readonly args: unknown;
  /** User-facing description of what this call does. */
  readonly label: string;
  run(ctx: TCtx): Promise<unknown>;
}

export type ToolPreparation<TCtx> =
  | { ok: true; call: PreparedToolCall<TCtx> }
  | { ok: false; error: string };

export interface AgentTool<TCtx> {
  readonly name: string;
  readonly description: string;
  readonly effect: ToolEffect;
  readonly intent?: AgentIntent;
  readonly navigationTarget?: string;
  /** Result stays valid for the rest of the conversation, so it is remembered and reused. */
  readonly reusable: boolean;
  /** JSON Schema of the arguments, as advertised to the model. */
  readonly inputSchema: Record<string, unknown>;
  isAvailable(ctx: TCtx): boolean;
  prepare(rawArgs: unknown): ToolPreparation<TCtx>;
}

export type ToolStepStatus = 'success' | 'failed' | 'awaiting_confirmation';

export interface AgentToolStep {
  /** The model's tool call id; pairs a step with its earlier `onStepStart` event. */
  id: string;
  tool: string;
  /** User-facing description; safe to show in clients, unlike tool names and arguments. */
  label: string;
  effect: ToolEffect;
  status: ToolStepStatus;
  args: unknown;
  output?: unknown;
  error?: string;
  intent?: AgentIntent;
  navigationTarget?: string;
  /** Answered from conversation memory; the tool did not run. */
  fromMemory?: boolean;
}

/** A reusable tool result remembered across turns of one conversation. */
export interface SessionFact {
  tool: string;
  args: unknown;
  output: unknown;
  /** ISO timestamp; facts expire after a fixed time. */
  recordedAt: string;
}

export interface AgentStepStart {
  id: string;
  label: string;
}

/** A write action previewed to the user and held until they confirm it on their next turn. */
export interface PendingAgentAction {
  tool: string;
  args: unknown;
}

export type AgentStopReason =
  | 'ready'
  | 'max_iterations'
  | 'planner_unavailable'
  | 'planner_interrupted';

export interface AgentTrace {
  steps: AgentToolStep[];
  pendingActions: PendingAgentAction[];
  stopReason: AgentStopReason;
  /** Conversation memory to carry into the next turn. */
  facts: SessionFact[];
}

export interface AgentRunInput<TCtx> {
  context: TCtx;
  tools: readonly AgentTool<TCtx>[];
  /** Instructions for the tool-using planning iterations. */
  plannerPrompt: string;
  /** Persona and rules for the end-stage answer to the user. */
  replyPrompt: string;
  history: LlmStreamMessage[];
  userMessage: string;
  language: string;
  /** Actions the user was shown last turn; only these may execute this turn. */
  approvedActions: readonly PendingAgentAction[];
  /** Reusable results remembered from earlier turns of this conversation. */
  knownFacts: readonly SessionFact[];
  /** A validated tool call is about to run (or be held for confirmation). */
  onStepStart?: (start: AgentStepStart) => void;
  onStep?: (step: AgentToolStep) => void;
}

/** Everything the end stage needs to answer the user, whatever the delivery mode. */
export interface AgentReplyInput {
  systemPrompt: string;
  messages: LlmStreamMessage[];
  language: string;
  fallbackText: string;
}

export type AgentFinalizer<TOut> = (
  reply: AgentReplyInput,
  trace: AgentTrace,
) => Promise<TOut>;

export interface AgentRunResult<TOut> extends AgentTrace {
  output: TOut;
}
