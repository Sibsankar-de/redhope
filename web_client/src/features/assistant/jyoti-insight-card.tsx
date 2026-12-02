import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AiInsight, AiInsightSeverity } from "@/domain/types";

const SEVERITY_VARIANT: Record<
  AiInsightSeverity,
  "ok" | "info" | "warn" | "critical"
> = {
  OK: "ok",
  INFO: "info",
  WARN: "warn",
  CRITICAL: "critical",
};

export function JyotiInsightCard({ insight }: { insight: AiInsight }) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3 py-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant={SEVERITY_VARIANT[insight.severity]}>
              {insight.severity}
            </Badge>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              {insight.category}
            </span>
          </div>
          <CardTitle>{insight.title}</CardTitle>
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono text-base font-bold tabular-nums text-foreground">
            {insight.metricValue}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {insight.metricLabel}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 py-3.5">
        <p className="text-sm text-foreground">{insight.summary}</p>
        <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {insight.recommendedAction}
          </p>
          <Link href={insight.actionHref} className="shrink-0">
            <Button size="sm" variant="outline">
              {insight.actionLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
