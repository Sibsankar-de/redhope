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
  CommunityFeedback,
  FeedbackStatus,
  UpdateFeedbackInput,
} from "@/domain/types";

function feedbackStatusVariant(
  status: FeedbackStatus,
): "ok" | "info" | "warn" {
  switch (status) {
    case "RESOLVED":
      return "ok";
    case "ACKNOWLEDGED":
      return "info";
    case "OPEN":
      return "warn";
  }
}

export function CommunityFeedbackPanel({
  feedbackList,
  onUpdateFeedback,
}: {
  feedbackList: CommunityFeedback[];
  onUpdateFeedback: (id: string, input: UpdateFeedbackInput) => Promise<void>;
}) {
  const [replyById, setReplyById] = React.useState<Record<string, string>>({});

  return (
    <Card>
      <CardHeader>
        <CardTitle>Community Feedback &amp; Reliability Loop</CardTitle>
        <CardDescription>
          Direct feedback from blood donors, patient families, and partner
          organizations to improve service quality.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {feedbackList.map((fb) => (
          <div
            key={fb.id}
            className="rounded-sm border border-border bg-surface p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold">{fb.authorName}</span>
                <Badge variant="outline">{fb.authorType}</Badge>
                <Badge variant="default">{fb.category}</Badge>
                <span className="font-mono text-xs font-semibold">
                  {fb.rating}/5 ★
                </span>
              </div>
              <Badge variant={feedbackStatusVariant(fb.status)}>
                {fb.status}
              </Badge>
            </div>

            <p className="text-xs text-foreground">{fb.comment}</p>

            {fb.orgReply ? (
              <div className="rounded-xs border border-border bg-surface-elevated px-3 py-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  Organization Reply:
                </span>{" "}
                {fb.orgReply}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <Input
                className="flex-1 min-w-48"
                placeholder="Write organization response..."
                value={replyById[fb.id] ?? ""}
                onChange={(e) =>
                  setReplyById((prev) => ({
                    ...prev,
                    [fb.id]: e.target.value,
                  }))
                }
              />
              {fb.status === "OPEN" ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void onUpdateFeedback(fb.id, {
                      status: "ACKNOWLEDGED",
                      orgReply: replyById[fb.id] || undefined,
                    })
                  }
                >
                  Acknowledge
                </Button>
              ) : null}
              {fb.status !== "RESOLVED" ? (
                <Button
                  size="sm"
                  onClick={() =>
                    void onUpdateFeedback(fb.id, {
                      status: "RESOLVED",
                      orgReply:
                        replyById[fb.id] ||
                        fb.orgReply ||
                        "Reviewed and resolved by coordination team.",
                    })
                  }
                >
                  Resolve
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
