"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import type {
  CommunityFeedback,
  RequestIntegrityFlag,
  RequestModerationStatus,
  UpdateFeedbackInput,
  VerificationCheckStatus,
  VerificationChecklistItem,
} from "@/domain/types";
import { trustRepository } from "@/lib/api/repositories";
import { CommunityFeedbackPanel } from "./community-feedback-panel";
import { RequestIntegrityPanel } from "./request-integrity-panel";
import { VerificationChecklistPanel } from "./verification-checklist-panel";

export function TrustWorkspace() {
  const [checklist, setChecklist] = React.useState<VerificationChecklistItem[]>(
    [],
  );
  const [flags, setFlags] = React.useState<RequestIntegrityFlag[]>([]);
  const [feedbackList, setFeedbackList] = React.useState<CommunityFeedback[]>(
    [],
  );
  const [loading, setLoading] = React.useState(true);

  const loadAll = React.useCallback(async () => {
    const [chk, flg, fb] = await Promise.all([
      trustRepository.listVerificationChecklist(),
      trustRepository.listRequestFlags(),
      trustRepository.listCommunityFeedback(),
    ]);
    setChecklist(chk);
    setFlags(flg);
    setFeedbackList(fb);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      trustRepository.listVerificationChecklist(),
      trustRepository.listRequestFlags(),
      trustRepository.listCommunityFeedback(),
    ]).then(([chk, flg, fb]) => {
      if (!active) return;
      setChecklist(chk);
      setFlags(flg);
      setFeedbackList(fb);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleUpdateCheck(
    id: string,
    status: VerificationCheckStatus,
    notes?: string,
  ) {
    await trustRepository.updateVerificationCheck(id, status, notes);
    await loadAll();
  }

  async function handleModerate(
    id: string,
    status: RequestModerationStatus,
    reviewerNotes?: string,
  ) {
    await trustRepository.moderateRequestFlag(id, status, reviewerNotes);
    await loadAll();
  }

  async function handleUpdateFeedback(id: string, input: UpdateFeedbackInput) {
    await trustRepository.updateFeedback(id, input);
    await loadAll();
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="text-xs text-muted-foreground">
          Loading trust verification, request integrity, and community
          feedback...
        </CardContent>
      </Card>
    );
  }

  const verifiedCount = checklist.filter((c) => c.status === "VERIFIED").length;
  const compliancePct =
    checklist.length > 0
      ? Math.round((verifiedCount / checklist.length) * 100)
      : 0;
  const pendingFlagsCount = flags.filter(
    (f) => f.status === "PENDING_REVIEW",
  ).length;
  const avgRating =
    feedbackList.length > 0
      ? (
          feedbackList.reduce((sum, f) => sum + f.rating, 0) /
          feedbackList.length
        ).toFixed(1)
      : "0.0";
  const openFeedbackCount = feedbackList.filter(
    (f) => f.status !== "RESOLVED",
  ).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">
              Verification Compliance
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {compliancePct}%
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              {verifiedCount} of {checklist.length} checks verified
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">
              Pending Integrity Reviews
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {pendingFlagsCount}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              {flags.length} total flagged requests
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">
              Community Trust Rating
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {avgRating}/5
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              Based on {feedbackList.length} community reviews
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">
              Open Feedback Items
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {openFeedbackCount}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              Awaiting organization resolution
            </div>
          </CardContent>
        </Card>
      </div>

      <VerificationChecklistPanel
        items={checklist}
        onUpdateCheck={handleUpdateCheck}
      />

      <RequestIntegrityPanel flags={flags} onModerate={handleModerate} />

      <CommunityFeedbackPanel
        feedbackList={feedbackList}
        onUpdateFeedback={handleUpdateFeedback}
      />
    </div>
  );
}
