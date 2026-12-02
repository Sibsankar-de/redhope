"use client";

import * as React from "react";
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
  BLOOD_GROUP_LABELS,
  type RequestIntegrityFlag,
  type RequestModerationStatus,
} from "@/domain/types";

function moderationVariant(
  status: RequestModerationStatus,
): "ok" | "warn" | "critical" {
  switch (status) {
    case "VERIFIED_SAFE":
      return "ok";
    case "PENDING_REVIEW":
      return "warn";
    case "FLAGGED_BLOCKED":
      return "critical";
  }
}

export function RequestIntegrityPanel({
  flags,
  onModerate,
}: {
  flags: RequestIntegrityFlag[];
  onModerate: (
    id: string,
    status: RequestModerationStatus,
    reviewerNotes?: string,
  ) => Promise<void>;
}) {
  const [notesById, setNotesById] = React.useState<Record<string, string>>({});

  return (
    <Card>
      <CardHeader>
        <CardTitle>Request Verification &amp; Abuse Prevention</CardTitle>
        <CardDescription>
          Review anomalous blood requests, duplicate patterns, and community
          reports before network-wide dispatch.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {flags.map((flag) => (
          <div
            key={flag.id}
            className="rounded-sm border border-border bg-surface p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {flag.requestId}
                  </span>
                  <span className="text-sm font-semibold">
                    {flag.patientName}
                  </span>
                  <Badge variant="outline">
                    {BLOOD_GROUP_LABELS[flag.bloodGroup]} • {flag.unitsRequired}{" "}
                    units
                  </Badge>
                  <Badge variant="warn">{flag.reason}</Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  {flag.city} • Risk Score:{" "}
                  <span className="font-mono font-semibold text-foreground">
                    {flag.riskScore}/100
                  </span>
                  {flag.reviewerNotes ? ` • Note: ${flag.reviewerNotes}` : ""}
                </div>
              </div>
              <Badge variant={moderationVariant(flag.status)}>
                {flag.status}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Input
                className="flex-1 min-w-48"
                placeholder="Reviewer verification note..."
                value={notesById[flag.id] ?? ""}
                onChange={(e) =>
                  setNotesById((prev) => ({
                    ...prev,
                    [flag.id]: e.target.value,
                  }))
                }
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void onModerate(
                    flag.id,
                    "VERIFIED_SAFE",
                    notesById[flag.id] || undefined,
                  )
                }
              >
                Verify Safe
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() =>
                  void onModerate(
                    flag.id,
                    "FLAGGED_BLOCKED",
                    notesById[flag.id] || undefined,
                  )
                }
              >
                Block Request
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
