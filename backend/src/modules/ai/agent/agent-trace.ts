import type {
  AgentIntent,
  AgentToolStep,
  AgentTrace,
  PendingAgentAction,
  SessionFact,
} from './agent.types.js';

const MAX_TOOL_RESULT_CHARS = 6000;
const MAX_REPLY_CONTEXT_CHARS = 12000;

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max)}…[truncated]`;
}

/** The tool message the planner sees for one step. */
export function serializeStepForModel(step: AgentToolStep): string {
  const payload =
    step.status === 'failed'
      ? { status: step.status, error: step.error }
      : { status: step.status, result: step.output };
  return truncate(JSON.stringify(payload), MAX_TOOL_RESULT_CHARS);
}

function describeStep(step: AgentToolStep): string {
  const header = `### ${step.tool} — ${step.status.toUpperCase()}`;
  const args = `Arguments: ${JSON.stringify(step.args)}`;
  const body =
    step.status === 'failed'
      ? `Error: ${step.error}`
      : step.status === 'awaiting_confirmation'
        ? 'NOT EXECUTED. Waiting for the user to confirm these exact details.'
        : `Result: ${JSON.stringify(step.output)}`;
  return [header, args, body].join('\n');
}

/** The factual context the end stage answers from. */
export function renderTraceForReply(trace: AgentTrace): string {
  if (trace.steps.length === 0) {
    return 'No platform actions were taken for this message.';
  }
  return truncate(
    trace.steps.map(describeStep).join('\n\n'),
    MAX_REPLY_CONTEXT_CHARS,
  );
}

/**
 * Results already known in this conversation, so neither the planner nor the
 * reply needs them fetched again.
 */
export function renderKnownFacts(facts: readonly SessionFact[]): string {
  if (facts.length === 0) {
    return '[Already known in this conversation]\nNothing yet.';
  }
  const lines = facts.map(
    (fact) => `- ${fact.tool} ${JSON.stringify(fact.args)}: ${JSON.stringify(fact.output)}`,
  );
  return truncate(
    [
      '[Already known in this conversation]',
      'These results are current. Use them directly; do not call tools to fetch them again.',
      ...lines,
    ].join('\n'),
    MAX_TOOL_RESULT_CHARS,
  );
}

/** The intent of the most recent step that did something meaningful. */
export function primaryIntent(
  steps: readonly AgentToolStep[],
  fallback: AgentIntent,
): AgentIntent {
  return (
    [...steps].reverse().find((s) => s.status !== 'failed' && s.intent)
      ?.intent ?? fallback
  );
}

export function primaryNavigationTarget(
  steps: readonly AgentToolStep[],
): string | null {
  return (
    [...steps]
      .reverse()
      .find((s) => s.status !== 'failed' && s.navigationTarget)
      ?.navigationTarget ?? null
  );
}

function humanizeToolName(tool: string): string {
  return tool.replace(/_/g, ' ');
}

/** Deterministic reply used when the language model cannot produce one. */
export function buildFallbackReply(trace: AgentTrace): string {
  if (trace.pendingActions.length > 0) {
    const actions = trace.pendingActions
      .map((a) => `${humanizeToolName(a.tool)} (${JSON.stringify(a.args)})`)
      .join('; ');
    return `Please confirm before I proceed: ${actions}. Reply "yes" to confirm.`;
  }
  if (trace.stopReason === 'planner_unavailable') {
    return 'Jyoti is temporarily unavailable. Please try again in a moment.';
  }
  return 'Sorry, I could not complete that right now. Please try again.';
}

export interface StoredAgentTrace {
  stopReason: AgentTrace['stopReason'];
  steps: Array<{ tool: string; status: AgentToolStep['status']; error?: string }>;
  pendingActions: PendingAgentAction[];
  facts: SessionFact[];
}

/** Compact trace persisted with the assistant message; keeps only remembered reusable outputs. */
export function toStoredTrace(trace: AgentTrace): StoredAgentTrace {
  return {
    stopReason: trace.stopReason,
    steps: trace.steps.map(({ tool, status, error }) => ({
      tool,
      status,
      ...(error ? { error } : {}),
    })),
    pendingActions: trace.pendingActions,
    facts: trace.facts,
  };
}
