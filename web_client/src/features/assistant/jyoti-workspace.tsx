"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, Send, Sparkles, Trash2 } from "lucide-react";
import { AuthNotice } from "@/components/auth-notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  JYOTI_DISCLAIMER,
  JYOTI_SUGGESTED_PROMPTS,
  JYOTI_WORKFLOW_SHORTCUTS,
} from "@/domain/jyoti-engine";
import type {
  AiInsight,
  AiMessage,
  AiSnapshotSummary,
} from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import { aiAssistantRepository } from "@/lib/api/repositories";
import { JyotiInsightCard } from "./jyoti-insight-card";
import { JyotiMessageView } from "./jyoti-message-view";

export function JyotiWorkspace() {
  const [insights, setInsights] = React.useState<AiInsight[]>([]);
  const [summary, setSummary] = React.useState<AiSnapshotSummary | null>(null);
  const [messages, setMessages] = React.useState<AiMessage[]>([]);
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<{
    text: string;
    unauthorized: boolean;
  } | null>(null);
  const initialQueryHandledRef = React.useRef(false);

  const loadWorkspace = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [insightsRes, history] = await Promise.all([
        aiAssistantRepository.getOperationalInsights(),
        aiAssistantRepository.getConversationHistory(),
      ]);
      setInsights(insightsRes.insights);
      setSummary(insightsRes.summary);
      setMessages(history);
    } catch (err) {
      const unauthorized =
        err instanceof ApiError && (err.status === 401 || err.status === 403);
      setError({
        text:
          err instanceof ApiError
            ? err.message
            : "Failed to load Jyoti AI operational workspace.",
        unauthorized,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const submitQuery = React.useCallback(async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;

    const optimisticUserMsg: AiMessage = {
      id: `user-temp-${Date.now()}`,
      role: "USER",
      content: trimmed,
      category: "GENERAL",
      timestamp: new Date().toISOString(),
    };

    setSubmitting(true);
    setQuery("");
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const assistantReply = await aiAssistantRepository.askJyoti(trimmed);
      setMessages((prev) => [...prev, assistantReply]);
    } catch (err) {
      const unauthorized =
        err instanceof ApiError && (err.status === 401 || err.status === 403);
      if (unauthorized) {
        setError({
          text: err instanceof ApiError ? err.message : "Authentication required.",
          unauthorized: true,
        });
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: "ASSISTANT",
            content:
              err instanceof ApiError
                ? err.message
                : "Unable to process that query right now. Please try again.",
            category: "GENERAL",
            timestamp: new Date().toISOString(),
          },
        ]);
      }
    } finally {
      setSubmitting(false);
    }
  }, []);

  React.useEffect(() => {
    if (loading || error || initialQueryHandledRef.current) return;
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get("q")?.trim();
    initialQueryHandledRef.current = true;
    if (initialQ) {
      void submitQuery(initialQ);
    }
  }, [loading, error, submitQuery]);

  async function handleClearHistory() {
    await aiAssistantRepository.clearConversationHistory();
    setMessages([]);
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitQuery(query);
  }

  if (error) {
    return (
      <AuthNotice message={error.text} isUnauthorized={error.unauthorized} />
    );
  }

  if (loading || !summary) {
    return (
      <div className="text-sm text-muted-foreground">
        Loading Jyoti AI workspace...
      </div>
    );
  }

  const shortageCount =
    summary.criticalOrOutGroups.length + summary.lowGroups.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-sm border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-sm bg-primary text-primary-foreground">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold">
              {summary.organizationName} — Jyoti Operational Intelligence
            </span>
            <Badge variant="info">PHASE 3 AI</Badge>
          </div>
          <p className="text-xs text-muted-foreground">{JYOTI_DISCLAIMER}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadWorkspace()}
          disabled={loading}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Snapshot
        </Button>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Card>
          <CardHeader className="py-3">
            <CardDescription>Total Units</CardDescription>
            <CardTitle className="font-mono text-2xl font-bold tabular-nums">
              {summary.totalUnitsAvailable}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="py-3">
            <CardDescription>Shortage Groups</CardDescription>
            <CardTitle className="font-mono text-2xl font-bold tabular-nums">
              {shortageCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="py-3">
            <CardDescription>Expiry Watch</CardDescription>
            <CardTitle className="font-mono text-2xl font-bold tabular-nums">
              {summary.expiryWatchGroups.length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="py-3">
            <CardDescription>Urgent Requests</CardDescription>
            <CardTitle className="font-mono text-2xl font-bold tabular-nums">
              {summary.urgentRequestsCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="col-span-2 lg:col-span-1">
          <CardHeader className="py-3">
            <CardDescription>Eligible Donors</CardDescription>
            <CardTitle className="font-mono text-2xl font-bold tabular-nums">
              {summary.eligibleDonorsCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>Ask Jyoti</CardTitle>
                <CardDescription>
                  Natural-language queries across inventory, shortages, expiry,
                  requests, donations, camps, and workflows.
                </CardDescription>
              </div>
              {messages.length > 0 ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void handleClearHistory()}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">
                  Suggested Prompts
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {JYOTI_SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={submitting}
                      onClick={() => void submitQuery(prompt)}
                      className="rounded-sm border border-border bg-surface px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-muted disabled:opacity-50 cursor-pointer text-left"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 border-t border-border pt-4">
                {messages.length === 0 ? (
                  <div className="rounded-sm border border-dashed border-border bg-surface px-4 py-8 text-center">
                    <p className="text-sm font-medium text-foreground">
                      No queries asked yet
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Select a suggested prompt above or ask a question below
                      about stock levels, urgent requests, or donation camps.
                    </p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <JyotiMessageView key={message.id} message={message} />
                  ))
                )}
              </div>

              <form
                onSubmit={handleFormSubmit}
                className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row"
              >
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask Jyoti (e.g., How many O- units do we have?)"
                  aria-label="Ask Jyoti"
                  disabled={submitting}
                />
                <Button
                  type="submit"
                  disabled={submitting || !query.trim()}
                  className="shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? "Analyzing..." : "Ask Jyoti"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>

        <aside className="lg:col-span-5 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Live Operational Insights
              </h2>
              <span className="font-mono text-[11px] text-muted-foreground">
                {insights.length} checks
              </span>
            </div>
            {insights.map((insight) => (
              <JyotiInsightCard key={insight.id} insight={insight} />
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Common Organizational Workflows</CardTitle>
              <CardDescription>
                Direct shortcuts to complete routine blood bank and coordination
                tasks.
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {JYOTI_WORKFLOW_SHORTCUTS.map((shortcut) => (
                <Link
                  key={shortcut.href}
                  href={shortcut.href}
                  className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-muted/50"
                >
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      {shortcut.label}
                    </div>
                    {shortcut.description ? (
                      <div className="text-xs text-muted-foreground">
                        {shortcut.description}
                      </div>
                    ) : null}
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
