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
import type {
  VerificationCheckStatus,
  VerificationChecklistItem,
} from "@/domain/types";

function checkStatusVariant(
  status: VerificationCheckStatus,
): "ok" | "warn" | "critical" {
  switch (status) {
    case "VERIFIED":
      return "ok";
    case "PENDING":
      return "warn";
    case "EXPIRED":
      return "critical";
  }
}

export function VerificationChecklistPanel({
  items,
  onUpdateCheck,
}: {
  items: VerificationChecklistItem[];
  onUpdateCheck: (
    id: string,
    status: VerificationCheckStatus,
    notes?: string,
  ) => Promise<void>;
}) {
  const [notesById, setNotesById] = React.useState<Record<string, string>>({});

  return (
    <Card>
      <CardHeader>
        <CardTitle>Enhanced Organization Verification Checklist</CardTitle>
        <CardDescription>
          Multi-point compliance checks covering licensing, cold-chain
          telemetry, emergency SLA, and data freshness hygiene.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-sm border border-border bg-surface p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{item.category}</Badge>
                  <span className="text-sm font-semibold">{item.label}</span>
                </div>
                {item.notes ? (
                  <p className="text-xs text-muted-foreground">{item.notes}</p>
                ) : null}
              </div>
              <Badge variant={checkStatusVariant(item.status)}>
                {item.status}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Input
                className="flex-1 min-w-48"
                placeholder="Update verification note..."
                value={notesById[item.id] ?? ""}
                onChange={(e) =>
                  setNotesById((prev) => ({
                    ...prev,
                    [item.id]: e.target.value,
                  }))
                }
              />
              {item.status !== "VERIFIED" ? (
                <Button
                  size="sm"
                  onClick={() =>
                    void onUpdateCheck(
                      item.id,
                      "VERIFIED",
                      notesById[item.id] || item.notes || undefined,
                    )
                  }
                >
                  Mark Verified
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void onUpdateCheck(
                      item.id,
                      "PENDING",
                      notesById[item.id] || item.notes || undefined,
                    )
                  }
                >
                  Request Re-Check
                </Button>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
