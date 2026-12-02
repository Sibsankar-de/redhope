"use client";

import * as React from "react";
import { AuthNotice } from "@/components/auth-notice";
import { RequestStatusBadge, UrgencyBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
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
import { ProgressBar } from "@/components/ui/progress";
import {
  BLOOD_GROUP_LABELS,
  BLOOD_GROUPS,
  type BloodRequest,
  type BloodRequestStatus,
  type RequestUrgency,
  type ResponseStatus,
} from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import { bloodRequestRepository } from "@/lib/api/repositories";
import { RequestCoordinationPanel } from "./request-coordination-panel";

type SortMode = "priority" | "newest" | "units_remaining";

const URGENCY_WEIGHT: Record<RequestUrgency, number> = {
  CRITICAL: 3,
  HIGH: 2,
  NORMAL: 1,
};

function getOfferedUnits(req: BloodRequest): number {
  return req.responses
    .filter((r) => r.status !== "REJECTED")
    .reduce((sum, r) => sum + r.unitsOffered, 0);
}

export function RequestManager() {
  const [requests, setRequests] = React.useState<BloodRequest[]>([]);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [urgencyFilter, setUrgencyFilter] = React.useState<string>("ALL");
  const [groupFilter, setGroupFilter] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [sortMode, setSortMode] = React.useState<SortMode>("priority");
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

  const filteredRequests = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = requests.filter((req) => {
      if (urgencyFilter !== "ALL" && req.urgency !== urgencyFilter) {
        return false;
      }
      if (groupFilter !== "ALL" && req.bloodGroup !== groupFilter) {
        return false;
      }
      if (q) {
        const matches =
          req.patientName.toLowerCase().includes(q) ||
          req.city.toLowerCase().includes(q) ||
          (req.hospitalName?.toLowerCase().includes(q) ?? false) ||
          req.address.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === "newest") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortMode === "units_remaining") {
        const remA = Math.max(0, a.unitsRequired - getOfferedUnits(a));
        const remB = Math.max(0, b.unitsRequired - getOfferedUnits(b));
        return remB - remA;
      }
      const weightDiff = URGENCY_WEIGHT[b.urgency] - URGENCY_WEIGHT[a.urgency];
      if (weightDiff !== 0) return weightDiff;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  }, [requests, urgencyFilter, groupFilter, searchQuery, sortMode]);

  const selectedRequest =
    filteredRequests.find((r) => r.id === activeRequestId) ??
    requests.find((r) => r.id === activeRequestId) ??
    null;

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

        <div className="rounded-sm border border-border bg-surface p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-mono text-muted-foreground">
              SHOWING {filteredRequests.length} OF {requests.length} REQUESTS
            </div>
            <div className="text-xs font-mono text-muted-foreground">
              SORTED BY {sortMode.replace("_", " ").toUpperCase()}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              placeholder="Search patient, hospital, city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search blood requests"
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter requests by status"
            >
              <option value="all">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="PARTIALLY_FULFILLED">Partially Fulfilled</option>
              <option value="FULFILLED">Fulfilled</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
            <Select
              value={urgencyFilter}
              onChange={(e) => setUrgencyFilter(e.target.value)}
              aria-label="Filter requests by urgency"
            >
              <option value="ALL">All Urgencies</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="NORMAL">Normal</option>
            </Select>
            <Select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              aria-label="Filter requests by blood group"
            >
              <option value="ALL">All Blood Groups</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {BLOOD_GROUP_LABELS[g]}
                </option>
              ))}
            </Select>
            <Select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Prioritize requests"
            >
              <option value="priority">Priority (Urgency + Age)</option>
              <option value="units_remaining">Most Units Needed</option>
              <option value="newest">Newest First</option>
            </Select>
          </div>
        </div>

        <div className="space-y-3">
          {filteredRequests.map((req) => {
            const offered = getOfferedUnits(req);
            const activeResponders = req.responses.filter(
              (r) => r.status !== "REJECTED",
            ).length;
            const isSelected = activeRequestId === req.id;

            return (
              <Card
                key={req.id}
                className={isSelected ? "border-primary" : undefined}
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold text-primary">
                          {BLOOD_GROUP_LABELS[req.bloodGroup]}
                        </span>
                        <span className="font-semibold text-sm">
                          {req.hospitalName || req.address}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground">
                          #{req.id.slice(0, 8)}
                        </span>
                        {req.targetOrganizationId ? (
                          <Badge variant="info">DIRECTED</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Patient:{" "}
                        <span className="text-foreground">
                          {req.patientName}
                        </span>{" "}
                        · {req.unitsRequired} units · {req.city}, {req.state} ·{" "}
                        <span className="font-mono">{req.contactPhone}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <UrgencyBadge urgency={req.urgency} />
                      <RequestStatusBadge status={req.status} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-muted-foreground">
                        FULFILMENT: {offered} / {req.unitsRequired} UNITS
                      </span>
                      <span className="text-muted-foreground">
                        {activeResponders} ORG RESPONDER
                        {activeResponders === 1 ? "" : "S"}
                      </span>
                    </div>
                    <ProgressBar
                      value={offered}
                      max={req.unitsRequired}
                      tone={
                        offered >= req.unitsRequired
                          ? "ok"
                          : offered > 0
                            ? "warn"
                            : "primary"
                      }
                    />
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

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      size="sm"
                      variant={isSelected ? "secondary" : "outline"}
                      onClick={() => openResponseForm(req)}
                    >
                      {req.status !== "FULFILLED" && req.status !== "CANCELLED"
                        ? "Respond & Coordinate"
                        : "View Coordination"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {filteredRequests.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-xs text-muted-foreground">
                No blood requests found for this filter.
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Response Desk</CardTitle>
            <CardDescription>
              {selectedRequest
                ? `Responding to ${selectedRequest.patientName} (${BLOOD_GROUP_LABELS[selectedRequest.bloodGroup]})`
                : "Select a blood request to coordinate donors or submit an organization response."}
            </CardDescription>
          </CardHeader>

          {selectedRequest &&
          selectedRequest.status !== "FULFILLED" &&
          selectedRequest.status !== "CANCELLED" ? (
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
                  Close
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Sending..." : "Send Response"}
                </Button>
              </CardFooter>
            </form>
          ) : (
            <CardContent className="text-xs text-muted-foreground">
              {selectedRequest
                ? "This request is closed. You can still review its coordination log below."
                : "Click “Respond & Coordinate” on any request to commit units, dispatch donors, or post updates."}
            </CardContent>
          )}
        </Card>

        {selectedRequest ? (
          <RequestCoordinationPanel request={selectedRequest} />
        ) : null}
      </div>
    </div>
  );
}
