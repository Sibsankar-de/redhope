import { z } from 'zod';
import { AiMessageRole, type Prisma } from '../../../generated/prisma/client.js';
import type { LlmStreamMessage } from '../providers/ai-llm.provider.js';
import type { StoredAgentTrace } from './agent-trace.js';
import { isToolCallPayload } from './textual-tool-calls.js';
import type { PendingAgentAction, SessionFact } from './agent.types.js';

export const HISTORY_MESSAGE_LIMIT = 12;

/** Remembered results older than this are fetched again, since the data may have changed. */
export const FACT_TTL_MS = 30 * 60 * 1000;

export interface StoredTurn {
  role: AiMessageRole;
  content: string;
  metadata: Prisma.JsonValue | null;
}

export interface ConversationContext {
  history: LlmStreamMessage[];
  /** Write actions the user was shown in the latest assistant reply. */
  pendingActions: PendingAgentAction[];
  /** Reusable results remembered from earlier turns and still fresh. */
  facts: SessionFact[];
}

export interface AssistantTurnMetadata {
  isError: boolean;
  agent?: StoredAgentTrace;
  errorDetail?: string;
}

const storedMetadataSchema = z.object({
  isError: z.boolean().optional(),
  agent: z
    .object({
      pendingActions: z
        .array(z.object({ tool: z.string(), args: z.unknown() }))
        .default([]),
      facts: z
        .array(
          z.object({
            tool: z.string(),
            args: z.unknown(),
            output: z.unknown(),
            recordedAt: z.string(),
          }),
        )
        .default([]),
    })
    .optional(),
});

function parseMetadata(metadata: Prisma.JsonValue | null) {
  const parsed = storedMetadataSchema.safeParse(metadata ?? {});
  return parsed.success ? parsed.data : {};
}

/** Round-trips through JSON so only plain JSON values are persisted. */
export function toJsonValue(value: AssistantTurnMetadata): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

/**
 * Builds the agent's view of a conversation from its most recent turns
 * (newest first), loaded before the new user message is stored. Pending
 * actions only carry over from the very latest turn, so a confirmation can
 * never apply to a preview older than the previous reply.
 */
export function buildConversationContext(
  recentNewestFirst: readonly StoredTurn[],
  now: Date = new Date(),
): ConversationContext {
  const latest = recentNewestFirst[0];
  const pendingActions =
    latest?.role === AiMessageRole.ASSISTANT
      ? (parseMetadata(latest.metadata).agent?.pendingActions ?? [])
      : [];

  // Replies that were raw tool calls would teach the model to answer that way again.
  const history = recentNewestFirst
    .filter((turn) => !parseMetadata(turn.metadata).isError)
    .filter((turn) => turn.role !== AiMessageRole.ASSISTANT || !isToolCallPayload(turn.content))
    .reverse()
    .map<LlmStreamMessage>((turn) => ({
      role: turn.role === AiMessageRole.USER ? 'user' : 'assistant',
      content: turn.content,
    }));

  // Each turn stores the full memory it carried forward, so the newest copy is complete.
  const latestMemory = recentNewestFirst
    .map((turn) => parseMetadata(turn.metadata).agent?.facts)
    .find((facts) => facts !== undefined) ?? [];
  const facts = latestMemory.filter(
    (fact) => now.getTime() - new Date(fact.recordedAt).getTime() < FACT_TTL_MS,
  );

  return { history, pendingActions, facts };
}
