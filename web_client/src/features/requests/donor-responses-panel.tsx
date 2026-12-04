"use client";

import { DonorResponseBadge } from "@/components/status-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BLOOD_GROUP_LABELS, type BloodRequest } from "@/domain/types";
import { getQueryErrorMessage } from "@/store/api/base-query";
import { useListDonorResponsesQuery } from "@/store/features/requests/requests-slice";

export function DonorResponsesPanel({ request }: { request: BloodRequest }) {
  const { data: responses = [], error, isLoading } =
    useListDonorResponsesQuery(request.id);
  const willing = responses.filter(
    (r) => r.status === "ACCEPTED" || r.status === "COMPLETED",
  ).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Donor Responses</CardTitle>
        <CardDescription>
          {responses.length === 0
            ? "No donors have been alerted for this request."
            : `${responses.length} donor(s) alerted · ${willing} can donate`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {error ? (
          <p className="text-xs text-status-critical">
            {getQueryErrorMessage(error, "Failed to load donor responses.")}
          </p>
        ) : null}
        {isLoading ? (
          <p className="text-xs text-muted-foreground">Loading…</p>
        ) : null}
        {responses.map((response) => (
          <div
            key={response.id}
            className="rounded-sm border border-border p-3 text-xs space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">
                {response.donor.fullName}{" "}
                <span className="font-mono text-primary">
                  {BLOOD_GROUP_LABELS[response.donor.bloodGroup]}
                </span>
              </span>
              <DonorResponseBadge status={response.status} />
            </div>
            <div className="text-muted-foreground">
              {response.donor.city ?? "Location not shared"}
              {response.donor.phone ? (
                <>
                  {" · "}
                  <span className="font-mono text-foreground">
                    {response.donor.phone}
                  </span>
                </>
              ) : null}
            </div>
            {response.message ? (
              <div className="text-muted-foreground">“{response.message}”</div>
            ) : null}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
