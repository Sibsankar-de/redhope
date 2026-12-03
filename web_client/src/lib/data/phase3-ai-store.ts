import {
  answerOrganizationalQuery,
  buildOperationalSnapshotSummary,
  generateOperationalInsights,
} from "@/domain/jyoti-engine";
import type {
  AiChatSession,
  AiInsightsResponse,
  AiMessage,
  AiOperationalSnapshot,
} from "@/domain/types";
import { ApiError } from "@/lib/api/client";

const HISTORY_KEY = "redhope.phase3.jyoti_history";
const CONVERSATION_ID_KEY = "redhope.phase3.jyoti_conversation_id";
const SESSIONS_KEY = "redhope.phase3.jyoti_sessions";
const ACTIVE_SESSION_KEY = "redhope.phase3.jyoti_active_session";
const MAX_HISTORY_MESSAGES = 40;
const MAX_SESSIONS = 20;

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function buildSessionTitle(query: string): string {
  const clean = query.trim().replace(/\s+/g, " ");
  if (clean.length <= 48) return clean || "Untitled chat";
  return `${clean.slice(0, 45)}...`;
}

function readLegacyHistory(): AiMessage[] {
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

function readSessions(): AiChatSession[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as AiChatSession[]) : [];
    }

    const legacyMessages = readLegacyHistory();
    if (legacyMessages.length === 0) return [];

    const firstUser = legacyMessages.find((m) => m.role === "USER");
    const migrated: AiChatSession = {
      id: `session-${Date.now()}`,
      title: buildSessionTitle(firstUser?.content ?? "Previous chat"),
      updatedAt:
        legacyMessages[legacyMessages.length - 1]?.timestamp ??
        new Date().toISOString(),
      conversationId:
        window.localStorage.getItem(CONVERSATION_ID_KEY) || undefined,
      messages: legacyMessages.slice(-MAX_HISTORY_MESSAGES),
    };
    writeSessions([migrated]);
    window.localStorage.setItem(ACTIVE_SESSION_KEY, migrated.id);
    return [migrated];
  } catch {
    return [];
  }
}

function writeSessions(sessions: AiChatSession[]): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(
      SESSIONS_KEY,
      JSON.stringify(sessions.slice(0, MAX_SESSIONS)),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function getActiveSessionId(): string | null {
  if (!canUseStorage()) return null;
  return window.localStorage.getItem(ACTIVE_SESSION_KEY) || null;
}

function setActiveSessionId(sessionId: string | null): void {
  if (!canUseStorage()) return;
  if (sessionId) {
    window.localStorage.setItem(ACTIVE_SESSION_KEY, sessionId);
  } else {
    window.localStorage.removeItem(ACTIVE_SESSION_KEY);
  }
}

function syncActiveSessionMessages(
  userMessage: AiMessage,
  assistantMessage: AiMessage,
): void {
  const sessions = readSessions();
  const activeId = getActiveSessionId();
  const conversationId = canUseStorage()
    ? window.localStorage.getItem(CONVERSATION_ID_KEY) || undefined
    : undefined;

  if (activeId) {
    const existing = sessions.find((s) => s.id === activeId);
    if (existing) {
      const updated: AiChatSession = {
        ...existing,
        updatedAt: assistantMessage.timestamp,
        conversationId: conversationId ?? existing.conversationId,
        messages: [...existing.messages, userMessage, assistantMessage].slice(
          -MAX_HISTORY_MESSAGES,
        ),
      };
      writeSessions([updated, ...sessions.filter((s) => s.id !== activeId)]);
      return;
    }
  }

  const created: AiChatSession = {
    id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: buildSessionTitle(userMessage.content),
    updatedAt: assistantMessage.timestamp,
    conversationId,
    messages: [userMessage, assistantMessage],
  };
  writeSessions([created, ...sessions]);
  setActiveSessionId(created.id);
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
      syncActiveSessionMessages(userMessage, assistantMessage);
      return assistantMessage;
    },

    getConversationHistory(): AiMessage[] {
      const sessions = readSessions();
      const activeId = getActiveSessionId();
      if (!activeId) return [];
      return sessions.find((s) => s.id === activeId)?.messages ?? [];
    },

    listChatSessions(): AiChatSession[] {
      return readSessions();
    },

    getActiveChatSessionId(): string | null {
      return getActiveSessionId();
    },

    selectChatSession(sessionId: string): AiMessage[] {
      const sessions = readSessions();
      const found = sessions.find((s) => s.id === sessionId);
      if (!found) return [];
      setActiveSessionId(found.id);
      if (canUseStorage()) {
        if (found.conversationId) {
          window.localStorage.setItem(CONVERSATION_ID_KEY, found.conversationId);
        } else {
          window.localStorage.removeItem(CONVERSATION_ID_KEY);
        }
      }
      return found.messages;
    },

    startNewChatSession(): void {
      setActiveSessionId(null);
      if (!canUseStorage()) return;
      window.localStorage.removeItem(CONVERSATION_ID_KEY);
    },

    getConversationId(): string | undefined {
      if (!canUseStorage()) return undefined;
      return window.localStorage.getItem(CONVERSATION_ID_KEY) || undefined;
    },

    setConversationId(id: string): void {
      if (!canUseStorage()) return;
      window.localStorage.setItem(CONVERSATION_ID_KEY, id);
      const activeId = getActiveSessionId();
      if (!activeId) return;
      const sessions = readSessions();
      writeSessions(
        sessions.map((s) =>
          s.id === activeId ? { ...s, conversationId: id } : s,
        ),
      );
    },

    appendExchange(query: string, assistantMessage: AiMessage): void {
      const userMessage: AiMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "USER",
        content: query.trim(),
        category: "GENERAL",
        timestamp: new Date().toISOString(),
      };
      syncActiveSessionMessages(userMessage, assistantMessage);
    },

    clearConversationHistory(): void {
      setActiveSessionId(null);
      if (!canUseStorage()) return;
      window.localStorage.removeItem(HISTORY_KEY);
      window.localStorage.removeItem(CONVERSATION_ID_KEY);
    },
  };
}
