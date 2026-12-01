"use client";

import * as React from "react";
import { AuthNotice } from "@/components/auth-notice";
import { RequestStatusBadge, UrgencyBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import {
  BLOOD_GROUP_LABELS,
  type BloodRequest,
  type BloodRequestStatus,
  type ResponseStatus,
} from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import { bloodRequestRepository } from "@/lib/api/repositories";

export function RequestManager() {
  const [requests, setRequests] = React.useState<BloodRequest[]>([]);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [activeRequestId, setActiveRequestId] = React.useState<string | null>(
    null,
  );
  const [decision, setDecision] = React.useState<ResponseStatus>("ACCEPTED");
  const [unitsOffered, setUnitsOffered] = React.useState<string>("1");
  const [message, setMessage] = React.useState<string>("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<{
    text: string;
    unauthorized: boolean;
  } | null>(null);

  const loadRequests = React.useCallback(async () => {
    const res = await bloodRequestRepository.listRequests({
      status:
        statusFilter === "all"
          ? undefined
          : (statusFilter as BloodRequestStatus),
    });
    setRequests(res.items);
  }, [statusFilter]);

  React.useEffect(() => {
    let active = true;
    bloodRequestRepository
      .listRequests({
        status:
          statusFilter === "all"
            ? undefined
            : (statusFilter as BloodRequestStatus),
      })
      .then((res) => {
        if (!active) return;
        setRequests(res.items);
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
              : "Failed to load blood requests.",
          unauthorized,
        });
      });

    return () => {
      active = false;
    };
  }, [statusFilter]);

  const selectedRequest =
    requests.find((r) => r.id === activeRequestId) ?? null;

  function openResponseForm(req: BloodRequest) {
    setActiveRequestId(req.id);
    setDecision("ACCEPTED");
    setUnitsOffered(String(req.unitsRequired));
    setMessage("");
  }

  async function handleSubmitResponse(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRequest) return;
    setSubmitting(true);
    setError(null);
    try {
      await bloodRequestRepository.respondToRequest(
        selectedRequest.id,
        decision,
        decision === "REJECTED" ? 0 : Math.max(0, Number(unitsOffered) || 0),
        message,
      );
      setActiveRequestId(null);
      await loadRequests();
    } catch (err) {
      setError({
        text:
          err instanceof ApiError ? err.message : "Failed to submit response.",
        unauthorized: false,
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (error?.unauthorized) {
    return <AuthNotice message={error.text} isUnauthorized />;
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        {error ? (
          <div className="rounded-sm border border-status-critical/40 bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
            {error.text}
          </div>
        ) : null}

        <div className="flex items-center justify-between">
          <div className="text-xs font-mono text-muted-foreground">
            SHOWING {requests.length} REQUESTS
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-44"
            aria-label="Filter requests by status"
          >
            <option value="all">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="PARTIALLY_FULFILLED">Partially Fulfilled</option>
            <option value="FULFILLED">Fulfilled</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </div>

        <div className="space-y-3">
          {requests.map((req) => (
            <Card key={req.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-primary">
                        {BLOOD_GROUP_LABELS[req.bloodGroup]}
                      </span>
                      <span className="font-semibold text-sm">
                        {req.hospitalName || req.address}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        #{req.id.slice(0, 8)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Patient:{" "}
                      <span className="text-foreground">{req.patientName}</span>{" "}
                      · {req.unitsRequired} units · {req.city}, {req.state} ·{" "}
                      <span className="font-mono">{req.contactPhone}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <UrgencyBadge urgency={req.urgency} />
                    <RequestStatusBadge status={req.status} />
                  </div>
                </div>

                {req.responses.length > 0 ? (
                  <div className="space-y-2">
                    {req.responses.map((resp) => (
                      <div
                        key={resp.id}
                        className="rounded-sm border border-border bg-surface p-3 text-xs space-y-1"
                      >
                        <div className="font-mono font-semibold uppercase">
                          {resp.organization?.name ?? "Organization"}:{" "}
                          {resp.status} ({resp.unitsOffered} units)
                        </div>
                        {resp.message ? (
                          <div className="text-muted-foreground">
                            {resp.message}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}

                {req.status !== "FULFILLED" && req.status !== "CANCELLED" ? (
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button size="sm" onClick={() => openResponseForm(req)}>
                      Respond / Update
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}

          {requests.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-xs text-muted-foreground">
                No blood requests found for this filter.
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      <div>
        <Card>
          <CardHeader>
            <CardTitle>Response Desk</CardTitle>
            <CardDescription>
              {selectedRequest
                ? `Responding to ${selectedRequest.patientName} (${BLOOD_GROUP_LABELS[selectedRequest.bloodGroup]})`
                : "Select an active blood request to record an organization response."}
            </CardDescription>
          </CardHeader>

          {selectedRequest ? (
            <form onSubmit={handleSubmitResponse}>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="resp-decision">Decision</Label>
                  <Select
                    id="resp-decision"
                    value={decision}
                    onChange={(e) =>
                      setDecision(e.target.value as ResponseStatus)
                    }
                  >
                    <option value="ACCEPTED">Accept Request</option>
                    <option value="PARTIALLY_FULFILLED">
                      Partially Fulfill
                    </option>
                    <option value="FULFILLED">Mark Fulfilled</option>
                    <option value="REJECTED">Decline</option>
                  </Select>
                </div>

                {decision !== "REJECTED" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="resp-units">Units Offered</Label>
                    <Input
                      id="resp-units"
                      type="number"
                      min={1}
                      max={selectedRequest.unitsRequired}
                      value={unitsOffered}
                      onChange={(e) => setUnitsOffered(e.target.value)}
                      required
                    />
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="resp-note">Dispatch / Coordination Note</Label>
                  <Textarea
                    id="resp-note"
                    placeholder="Pickup instructions, dispatch desk, or reason..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setActiveRequestId(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Sending..." : "Send Response"}
                </Button>
              </CardFooter>
            </form>
          ) : (
            <CardContent className="text-xs text-muted-foreground">
              Click &ldquo;Respond / Update&rdquo; on any active request to
              commit units, mark fulfilled, or decline.
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
