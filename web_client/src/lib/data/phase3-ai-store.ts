import {
  answerOrganizationalQuery,
  buildOperationalSnapshotSummary,
  generateOperationalInsights,
} from "@/domain/jyoti-engine";
import type {
  AiInsightsResponse,
  AiMessage,
  AiOperationalSnapshot,
} from "@/domain/types";
import { ApiError } from "@/lib/api/client";

const HISTORY_KEY = "redhope.phase3.jyoti_history";
const CONVERSATION_ID_KEY = "redhope.phase3.jyoti_conversation_id";
const MAX_HISTORY_MESSAGES = 40;

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readHistory(): AiMessage[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as AiMessage[]) : [];
  } catch {
    return [];
  }
}

function writeHistory(messages: AiMessage[]): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(messages.slice(-MAX_HISTORY_MESSAGES)),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export interface SnapshotLoaders {
  loadSnapshot: () => Promise<AiOperationalSnapshot>;
}

function isAuthError(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 401 || err.status === 403);
}

export function createLocalAiStore(loaders: SnapshotLoaders) {
  return {
    async getOperationalInsights(): Promise<AiInsightsResponse> {
      try {
        const snapshot = await loaders.loadSnapshot();
        return {
          insights: generateOperationalInsights(snapshot),
          summary: buildOperationalSnapshotSummary(snapshot),
        };
      } catch (err) {
        if (isAuthError(err)) throw err;
        throw err;
      }
    },

    async askJyoti(query: string): Promise<AiMessage> {
      const trimmed = query.trim();
      const userMessage: AiMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "USER",
        content: trimmed,
        category: "GENERAL",
        timestamp: new Date().toISOString(),
      };

      const snapshot = await loaders.loadSnapshot();
      const assistantMessage = answerOrganizationalQuery(trimmed, snapshot);
      const nextHistory = [...readHistory(), userMessage, assistantMessage];
      writeHistory(nextHistory);
      return assistantMessage;
    },

    getConversationHistory(): AiMessage[] {
      return readHistory();
    },

    getConversationId(): string | undefined {
      if (!canUseStorage()) return undefined;
      return window.localStorage.getItem(CONVERSATION_ID_KEY) || undefined;
    },

    setConversationId(id: string): void {
      if (!canUseStorage()) return;
      window.localStorage.setItem(CONVERSATION_ID_KEY, id);
    },

    appendExchange(query: string, assistantMessage: AiMessage): void {
      const userMessage: AiMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "USER",
        content: query.trim(),
        category: "GENERAL",
        timestamp: new Date().toISOString(),
      };
      writeHistory([...readHistory(), userMessage, assistantMessage]);
    },

    clearConversationHistory(): void {
      if (!canUseStorage()) return;
      window.localStorage.removeItem(HISTORY_KEY);
      window.localStorage.removeItem(CONVERSATION_ID_KEY);
    },
  };
}
