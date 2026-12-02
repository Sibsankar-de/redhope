import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import type { OrganizationPerformanceScore } from "@/domain/types";

function gradeVariant(
  grade: OrganizationPerformanceScore["grade"],
): "ok" | "info" | "warn" | "critical" {
  switch (grade) {
    case "A":
      return "ok";
    case "B":
      return "info";
    case "C":
      return "warn";
    case "D":
      return "critical";
  }
}

export function PerformanceScorecard({
  score,
}: {
  score: OrganizationPerformanceScore;
}) {
  const dimensions: Array<{
    label: string;
    value: number;
    tone: "primary" | "ok" | "warn";
  }> = [
    {
      label: "Stock Health",
      value: score.stockHealthScore,
      tone: score.stockHealthScore >= 70 ? "ok" : "warn",
    },
    {
      label: "Request Fulfilment",
      value: score.fulfilmentScore,
      tone: score.fulfilmentScore >= 70 ? "ok" : "warn",
    },
    {
      label: "Data Freshness SLA",
      value: score.dataFreshnessScore,
      tone: score.dataFreshnessScore >= 75 ? "ok" : "warn",
    },
    {
      label: "Community & Camps",
      value: score.communityScore,
      tone: "primary",
    },
  ];

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-4">
        <div>
          <CardTitle>Organization Performance Tracking</CardTitle>
          <CardDescription>
            Composite operational score across inventory health, fulfilment,
            data freshness, and community activity.
          </CardDescription>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="font-mono text-2xl font-bold tabular-nums">
              {score.overallScore}
              <span className="text-xs font-normal text-muted-foreground">
                /100
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              Composite Index
            </div>
          </div>
          <Badge variant={gradeVariant(score.grade)} className="text-sm px-2.5 py-1">
            Grade {score.grade}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {dimensions.map((dim) => (
            <div
              key={dim.label}
              className="rounded-sm border border-border bg-surface p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground">
                  {dim.label}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {dim.value}%
                </span>
              </div>
              <ProgressBar value={dim.value} tone={dim.tone} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
