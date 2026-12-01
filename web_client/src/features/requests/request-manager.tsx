"use client";

import * as React from "react";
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
import type {
  BloodRequest,
  BloodRequestStatus,
  RequestResponseDecision,
} from "@/domain/types";
import { bloodRequestRepository } from "@/lib/data/local-repositories";

export function RequestManager() {
  const [requests, setRequests] = React.useState<BloodRequest[]>([]);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [activeRequestId, setActiveRequestId] = React.useState<string | null>(
    null,
  );
  const [decision, setDecision] =
    React.useState<RequestResponseDecision>("accepted");
  const [unitsCommitted, setUnitsCommitted] = React.useState<string>("1");
  const [note, setNote] = React.useState<string>("");

  const loadRequests = React.useCallback(async () => {
    const data = await bloodRequestRepository.listRequests();
    setRequests(data);
  }, []);

  React.useEffect(() => {
    let active = true;
    bloodRequestRepository.listRequests().then((data) => {
      if (active) setRequests(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const filtered = requests.filter(
    (req) => statusFilter === "all" || req.status === (statusFilter as BloodRequestStatus),
  );

  const selectedRequest =
    requests.find((r) => r.id === activeRequestId) ?? null;

  function openResponseForm(req: BloodRequest) {
    setActiveRequestId(req.id);
    setDecision("accepted");
    setUnitsCommitted(String(req.unitsRequired));
    setNote("");
  }

  async function handleSubmitResponse(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRequest) return;
    await bloodRequestRepository.respondToRequest(
      selectedRequest.id,
      decision,
      Number(unitsCommitted) || 0,
      note,
    );
    setActiveRequestId(null);
    await loadRequests();
  }

  async function handleMarkFulfilled(id: string) {
    await bloodRequestRepository.markFulfilled(id);
    await loadRequests();
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-mono text-muted-foreground">
            SHOWING {filtered.length} OF {requests.length} REQUESTS
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-40"
            aria-label="Filter requests by status"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="responded">Responded</option>
            <option value="fulfilled">Fulfilled</option>
            <option value="declined">Declined</option>
          </Select>
        </div>

        <div className="space-y-3">
          {filtered.map((req) => (
            <Card key={req.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-primary">
                        {req.bloodGroup}
                      </span>
                      <span className="font-semibold text-sm">
                        {req.hospitalName}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        #{req.id}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Patient: <span className="text-foreground">{req.patientName}</span>{" "}
                      · {req.unitsRequired} units required · {req.city} ·{" "}
                      <span className="font-mono">{req.contactPhone}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <UrgencyBadge urgency={req.urgency} />
                    <RequestStatusBadge status={req.status} />
                  </div>
                </div>

                {req.organizationResponse ? (
                  <div className="rounded-sm border border-border bg-surface p-3 text-xs space-y-1">
                    <div className="font-mono font-semibold uppercase">
                      Organization Response: {req.organizationResponse.decision} (
                      {req.organizationResponse.unitsCommitted} units)
                    </div>
                    <div className="text-muted-foreground">
                      {req.organizationResponse.note}
                    </div>
                  </div>
                ) : null}

                <div className="flex items-center justify-end gap-2 pt-1">
                  {req.status === "open" ? (
                    <Button size="sm" onClick={() => openResponseForm(req)}>
                      Respond to Request
                    </Button>
                  ) : null}
                  {req.status === "responded" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleMarkFulfilled(req.id)}
                    >
                      Mark Fulfilled
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <Card>
          <CardHeader>
            <CardTitle>Response Desk</CardTitle>
            <CardDescription>
              {selectedRequest
                ? `Responding to #${selectedRequest.id} (${selectedRequest.bloodGroup})`
                : "Select an open blood request to record an organization response."}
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
                      setDecision(e.target.value as RequestResponseDecision)
                    }
                  >
                    <option value="accepted">Accept Full Request</option>
                    <option value="partial">Partial Fulfillment</option>
                    <option value="declined">Decline</option>
                  </Select>
                </div>

                {decision !== "declined" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="resp-units">Units Committed</Label>
                    <Input
                      id="resp-units"
                      type="number"
                      min={1}
                      max={selectedRequest.unitsRequired}
                      value={unitsCommitted}
                      onChange={(e) => setUnitsCommitted(e.target.value)}
                      required
                    />
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="resp-note">Dispatch / Coordination Note</Label>
                  <Textarea
                    id="resp-note"
                    placeholder="Pickup instructions, dispatch desk, or reason..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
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
                <Button type="submit">Send Response</Button>
              </CardFooter>
            </form>
          ) : (
            <CardContent className="text-xs text-muted-foreground">
              Click &ldquo;Respond to Request&rdquo; on any open request to
              commit units or decline.
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
