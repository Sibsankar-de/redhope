"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, History, Plus } from "lucide-react";
import { AuthNotice } from "@/components/auth-notice";
import { JyotiLogo } from "@/components/brand/jyoti-logo";
import { useNav } from "@/components/layout/nav-context";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { JYOTI_DISCLAIMER, JYOTI_SUGGESTED_PROMPTS } from "@/domain/jyoti-engine";
import type { AiChatSession, AiMessage } from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import { aiAssistantRepository } from "@/lib/api/repositories";
import { JyotiMessageView } from "./jyoti-message-view";

export function JyotiWorkspace({ chatRoomId }: { chatRoomId?: string }) {
  const router = useRouter();
  const { setOverride } = useNav();
  const [sessions, setSessions] = React.useState<AiChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = React.useState<string | null>(
    chatRoomId ?? null,
  );
  const [messages, setMessages] = React.useState<AiMessage[]>([]);
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<{
    text: string;
    unauthorized: boolean;
  } | null>(null);
  const initialQueryHandledRef = React.useRef(false);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      aiAssistantRepository.listChatSessions(),
      chatRoomId
        ? aiAssistantRepository.selectChatSession(chatRoomId)
        : Promise.resolve([] as AiMessage[]),
    ])
      .then(([allSessions, roomMessages]) => {
        if (!active) return;
        setSessions(allSessions);
        setActiveSessionId(chatRoomId ?? null);
        setMessages(roomMessages);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        const unauthorized =
          err instanceof ApiError && (err.status === 401 || err.status === 403);
        setError({
          text:
            err instanceof ApiError
              ? err.message
              : "Failed to load Jyoti conversation.",
          unauthorized,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [chatRoomId]);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, submitting]);

  const submitQuery = React.useCallback(
    async (rawQuery: string) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) return;

      const nowIso = new Date().toISOString();
      const userMsgId = `user-temp-${Date.now()}`;
      const streamMsgId = `assistant-stream-${Date.now()}`;

      setSubmitting(true);
      setQuery("");
      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          role: "USER",
          content: trimmed,
          category: "GENERAL",
          timestamp: nowIso,
        },
        {
          id: streamMsgId,
          role: "ASSISTANT",
          content: "",
          category: "GENERAL",
          timestamp: nowIso,
        },
      ]);

      try {
        await aiAssistantRepository.streamOrganizationChat(
          {
            message: trimmed,
            conversationId: activeSessionId ?? undefined,
          },
          {
            onRoom(room) {
              setActiveSessionId(room.conversationId);
              setSessions((prev) => {
                const rest = prev.filter((s) => s.id !== room.conversationId);
                return [
                  {
                    id: room.conversationId,
                    title: room.title,
                    updatedAt: new Date().toISOString(),
                    messages: [],
                  },
                  ...rest,
                ];
              });
              if (
                typeof window !== "undefined" &&
                window.location.pathname !== `/jyoti/${room.conversationId}`
              ) {
                window.history.replaceState(
                  null,
                  "",
                  `/jyoti/${room.conversationId}`,
                );
              }
            },
            onDelta(text) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === streamMsgId
                    ? { ...msg, content: msg.content + text }
                    : msg,
                ),
              );
            },
            onDone(meta) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === streamMsgId
                    ? {
                        ...msg,
                        id: meta.messageId,
                        isError: false,
                        disclaimer: meta.disclaimer,
                      }
                    : msg,
                ),
              );
            },
            onError(errPayload) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === streamMsgId
                    ? {
                        ...msg,
                        id: errPayload.messageId ?? streamMsgId,
                        content:
                          errPayload.message || "Something went wrong. Try again.",
                        isError: true,
                      }
                    : msg,
                ),
              );
            },
          },
        );
      } catch (err) {
        const unauthorized =
          err instanceof ApiError && (err.status === 401 || err.status === 403);
        if (unauthorized) {
          setError({
            text:
              err instanceof ApiError ? err.message : "Authentication required.",
            unauthorized: true,
          });
        } else {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === streamMsgId && !msg.content
                ? {
                    ...msg,
                    content: "Something went wrong. Try again.",
                    isError: true,
                  }
                : msg,
            ),
          );
        }
      } finally {
        setSubmitting(false);
      }
    },
    [activeSessionId],
  );

  React.useEffect(() => {
    if (loading || error || initialQueryHandledRef.current || chatRoomId) return;
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get("q")?.trim();
    initialQueryHandledRef.current = true;
    if (initialQ) {
      queueMicrotask(() => {
        void submitQuery(initialQ);
      });
    }
  }, [loading, error, chatRoomId, submitQuery]);

  const handleSelectSession = React.useCallback(
    (sessionId: string) => {
      if (!sessionId || sessionId === activeSessionId) return;
      router.push(`/jyoti/${sessionId}`);
    },
    [activeSessionId, router],
  );

  const handleNewChat = React.useCallback(async () => {
    await aiAssistantRepository.startNewChatSession();
    setActiveSessionId(null);
    setMessages([]);
    router.push("/jyoti");
  }, [router]);

  React.useEffect(() => {
    setOverride({
      title: "Jyoti",
      subtitle: null,
      icon: <JyotiLogo size="sm" priority />,
      fullBleed: true,
      actions: loading ? null : (
        <div className="flex items-center gap-2">
          {sessions.length > 0 ? (
            <Select
              value={activeSessionId ?? ""}
              onValueChange={handleSelectSession}
              disabled={submitting}
            >
              <SelectTrigger
                size="sm"
                aria-label="Previous chats"
                className="w-44 sm:w-64 bg-background"
              >
                <History className="h-3.5 w-3.5 text-muted-foreground" />
                <SelectValue placeholder="Previous chats" />
              </SelectTrigger>
              <SelectContent align="end">
                {sessions.map((session) => (
                  <SelectItem key={session.id} value={session.id}>
                    {session.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}

          <Button
            size="sm"
            variant="outline"
            disabled={submitting || (messages.length === 0 && !activeSessionId)}
            onClick={() => void handleNewChat()}
          >
            <Plus className="h-3.5 w-3.5" />
            New Chat
          </Button>
        </div>
      ),
    });
  }, [
    setOverride,
    loading,
    sessions,
    activeSessionId,
    submitting,
    messages.length,
    handleSelectSession,
    handleNewChat,
  ]);

  React.useEffect(() => {
    return () => {
      setOverride(null);
    };
  }, [setOverride]);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitQuery(query);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!submitting && query.trim()) {
        void submitQuery(query);
      }
    }
  }

  if (error) {
    return (
      <AuthNotice message={error.text} isUnauthorized={error.unauthorized} />
    );
  }

  if (loading) {
    return (
      <div className="flex h-[calc(100dvh-3.5rem)] w-full flex-col space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-5xl space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-16 w-3/4" />
        </div>
      </div>
    );
  }

  const lastMessage = messages[messages.length - 1];
  const isWaitingFirstChunk =
    submitting &&
    lastMessage?.role === "ASSISTANT" &&
    lastMessage.content.length === 0;

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] w-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center text-center space-y-6">
            <div className="flex flex-col items-center space-y-3">
              <JyotiLogo size="xl" priority />
              <div className="space-y-1">
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  How can I help today?
                </h2>
                <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
                  Conversational blood bank &amp; coordination assistant
                </p>
              </div>
            </div>

            <div className="grid w-full gap-2.5 sm:grid-cols-2">
              {JYOTI_SUGGESTED_PROMPTS.map((prompt) => (
                <Button
                  key={prompt}
                  type="button"
                  variant="outline"
                  disabled={submitting}
                  onClick={() => void submitQuery(prompt)}
                  className="h-auto justify-start whitespace-normal bg-surface px-4 py-3 text-left text-xs font-normal text-foreground"
                >
                  {prompt}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-5xl space-y-5 px-1">
            {messages
              .filter(
                (msg) =>
                  !(
                    msg.role === "ASSISTANT" &&
                    msg.content.length === 0 &&
                    submitting
                  ),
              )
              .map((message) => (
                <JyotiMessageView key={message.id} message={message} />
              ))}

            {isWaitingFirstChunk ? (
              <div className="flex items-center gap-2.5 py-2 text-xs text-muted-foreground">
                <JyotiLogo size="sm" />
                <span>Jyoti is analyzing your live records...</span>
              </div>
            ) : null}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="px-4 pb-4 pt-3 sm:px-6 lg:px-8">
        <form
          onSubmit={handleFormSubmit}
          className="mx-auto w-full max-w-5xl space-y-2"
        >
          <div className="flex items-end gap-2 rounded-lg border border-input bg-surface p-2 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/25">
            <Textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Jyoti... (Enter to send, Shift+Enter for new line)"
              aria-label="Message Jyoti"
              disabled={submitting}
              rows={1}
              className="min-h-9 max-h-40 resize-none border-0 bg-transparent px-2 py-1.5 shadow-none focus-visible:ring-0 dark:bg-transparent"
            />
            <Button
              type="submit"
              size="icon-sm"
              disabled={submitting || !query.trim()}
              aria-label="Send message"
              className="shrink-0"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
            </Button>
          </div>
          <p className="text-center text-[11px] text-muted-foreground">
            {JYOTI_DISCLAIMER}
          </p>
        </form>
      </div>
    </div>
  );
}
