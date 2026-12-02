"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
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
import type { AiInsight, AiInsightSeverity } from "@/domain/types";
import { aiAssistantRepository } from "@/lib/api/repositories";

const SEVERITY_VARIANT: Record<
  AiInsightSeverity,
  "ok" | "info" | "warn" | "critical"
> = {
  OK: "ok",
  INFO: "info",
  WARN: "warn",
  CRITICAL: "critical",
};

export function JyotiDashboardBrief() {
  const router = useRouter();
  const [insights, setInsights] = React.useState<AiInsight[]>([]);
  const [prompt, setPrompt] = React.useState("");

  React.useEffect(() => {
    let active = true;
    aiAssistantRepository
      .getOperationalInsights()
      .then((res) => {
        if (!active) return;
        setInsights(res.insights.slice(0, 3));
      })
      .catch(() => {
        // Dashboard already handles auth/network error states at the top level
      });
    return () => {
      active = false;
    };
  }, []);

  function handleQuickAsk(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      router.push("/assistant");
      return;
    }
    router.push(`/assistant?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-sm bg-primary text-primary-foreground">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div>
            <CardTitle>Jyoti AI Operational Brief</CardTitle>
            <CardDescription>
              Real-time shortage, shelf-life, and request intelligence for your
              team.
            </CardDescription>
          </div>
        </div>
        <Link href="/assistant">
          <Button size="sm" variant="outline">
            Open Jyoti AI
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="space-y-4">
        {insights.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-3">
            {insights.map((insight) => (
              <div
                key={insight.id}
                className="rounded-sm border border-border bg-surface p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={SEVERITY_VARIANT[insight.severity]}>
                    {insight.severity}
                  </Badge>
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {insight.metricValue}
                  </span>
                </div>
                <div className="text-xs font-semibold text-foreground">
                  {insight.title}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {insight.summary}
                </p>
              </div>
            ))}
          </div>
        ) : null}

        <form
          onSubmit={handleQuickAsk}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask Jyoti about shortages, expiry risks, or urgent requests..."
            aria-label="Quick ask Jyoti"
          />
          <Button type="submit" size="sm" className="shrink-0">
            Ask Jyoti
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
