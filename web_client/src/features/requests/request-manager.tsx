"use client";

import * as React from "react";
import { ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { AuthNotice } from "@/components/auth-notice";
import {
  InventoryMatchBadge,
  RequestStatusBadge,
  RoutingStatusBadge,
  UrgencyBadge,
} from "@/components/status-badge";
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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ProgressBar } from "@/components/ui/progress";
import {
  BLOOD_GROUP_LABELS,
  BLOOD_GROUPS,
  type BloodRequest,
  type RequestUrgency,
  type ResponseStatus,
  type RoutedRequest,
} from "@/domain/types";
import {
  getQueryErrorMessage,
  isUnauthorizedError,
} from "@/store/api/base-query";
import {
  setActiveRequestId,
  setGroupFilter,
  setScope,
  setSearchQuery,
  setSortMode,
  setStatusFilter,
  setUrgencyFilter,
  useListRequestsQuery,
  useListRoutedRequestsQuery,
  useRespondToRequestMutation,
  type RequestScope,
  type RequestSortMode,
} from "@/store/features/requests/requests-slice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { DonorResponsesPanel } from "./donor-responses-panel";
import { RequestCoordinationPanel } from "./request-coordination-panel";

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

const SCOPE_LABELS: Record<RequestScope, string> = {
  routed: "Routed to us",
  all: "All requests",
};

export function RequestManager() {
  const dispatch = useAppDispatch();
  const {
    scope,
    statusFilter,
    urgencyFilter,
    groupFilter,
    searchQuery,
    sortMode,
    activeRequestId,
  } = useAppSelector((state) => state.requests);

  const { data: requestsData, error: allError } = useListRequestsQuery(
    { status: statusFilter === "all" ? undefined : statusFilter },
    { skip: scope !== "all" },
  );
  const { data: routedData, error: routedError } = useListRoutedRequestsQuery(
    undefined,
    { skip: scope !== "routed" },
  );
  const loadError = scope === "routed" ? routedError : allError;
  const [respondToRequest, { isLoading: submitting }] =
    useRespondToRequestMutation();

  const routingByRequestId = React.useMemo(
    () =>
      new Map<string, RoutedRequest>(
        (routedData?.items ?? []).map((item) => [item.request.id, item]),
      ),
    [routedData],
  );
  const requests = React.useMemo(() => {
    if (scope === "all") return requestsData?.items ?? [];
    const routed = (routedData?.items ?? []).map((item) => item.request);
    return statusFilter === "all"
      ? routed
      : routed.filter((req) => req.status === statusFilter);
  }, [scope, requestsData, routedData, statusFilter]);
  const [decision, setDecision] = React.useState<ResponseStatus>("ACCEPTED");
  const [unitsOffered, setUnitsOffered] = React.useState<string>("1");
  const [message, setMessage] = React.useState<string>("");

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
    dispatch(setActiveRequestId(req.id));
    setDecision("ACCEPTED");
    setUnitsOffered(String(req.unitsRequired));
    setMessage("");
  }

  async function handleSubmitResponse(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRequest) return;
    try {
      await respondToRequest({
        requestId: selectedRequest.id,
        status: decision,
        unitsOffered:
          decision === "REJECTED" ? 0 : Math.max(0, Number(unitsOffered) || 0),
        message,
      }).unwrap();
      dispatch(setActiveRequestId(null));
      toast.success("Response submitted.");
    } catch (err) {
      toast.error(getQueryErrorMessage(err, "Failed to submit response."));
    }
  }

  if (isUnauthorizedError(loadError)) {
    return (
      <AuthNotice
        message={getQueryErrorMessage(
          loadError,
          "Failed to load blood requests.",
        )}
        isUnauthorized
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        {loadError ? (
          <div className="rounded-sm border border-status-critical/40 bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
            {getQueryErrorMessage(loadError, "Failed to load blood requests.")}
          </div>
        ) : null}

        <div className="rounded-sm border border-border bg-surface p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1" role="group" aria-label="Request scope">
              {(Object.keys(SCOPE_LABELS) as RequestScope[]).map((value) => (
                <Button
                  key={value}
                  size="sm"
                  variant={scope === value ? "secondary" : "ghost"}
                  aria-pressed={scope === value}
                  onClick={() => dispatch(setScope(value))}
                >
                  {SCOPE_LABELS[value]}
                </Button>
              ))}
            </div>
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
              onChange={(e) => dispatch(setSearchQuery(e.target.value))}
              aria-label="Search blood requests"
            />
            <Select
              value={statusFilter}
              onValueChange={(value) => dispatch(setStatusFilter(value))}
            >
              <SelectTrigger
                className="w-full"
                aria-label="Filter requests by status"
              >
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="ACCEPTED">Accepted</SelectItem>
                <SelectItem value="PARTIALLY_FULFILLED">
                  Partially Fulfilled
                </SelectItem>
                <SelectItem value="FULFILLED">Fulfilled</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={urgencyFilter}
              onValueChange={(value) => dispatch(setUrgencyFilter(value))}
            >
              <SelectTrigger
                className="w-full"
                aria-label="Filter requests by urgency"
              >
                <SelectValue placeholder="All Urgencies" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Urgencies</SelectItem>
                <SelectItem value="CRITICAL">Critical</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="NORMAL">Normal</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={groupFilter}
              onValueChange={(value) => dispatch(setGroupFilter(value))}
            >
              <SelectTrigger
                className="w-full"
                aria-label="Filter requests by blood group"
              >
                <SelectValue placeholder="All Blood Groups" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Blood Groups</SelectItem>
                {BLOOD_GROUPS.map((g) => (
                  <SelectItem key={g} value={g} className="font-mono">
                    {BLOOD_GROUP_LABELS[g]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={sortMode}
              onValueChange={(value) =>
                dispatch(setSortMode(value as RequestSortMode))
              }
            >
              <SelectTrigger
                className="w-full"
                aria-label="Prioritize requests"
              >
                <SelectValue placeholder="Sort order" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="priority">
                  Priority (Urgency + Age)
                </SelectItem>
                <SelectItem value="units_remaining">
                  Most Units Needed
                </SelectItem>
                <SelectItem value="newest">Newest First</SelectItem>
              </SelectContent>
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
            const routed = routingByRequestId.get(req.id);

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

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <InventoryMatchBadge status={req.inventoryMatch} />
                      <UrgencyBadge urgency={req.urgency} />
                      <RequestStatusBadge status={req.status} />
                    </div>
                  </div>

                  {routed ? (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-xs font-mono text-muted-foreground">
                      <RoutingStatusBadge status={routed.routing.status} />
                      <span>
                        YOUR STOCK: {routed.routing.compatibleUnits} COMPATIBLE
                        UNIT{routed.routing.compatibleUnits === 1 ? "" : "S"}
                      </span>
                      <span>
                        DONORS: {routed.donors.alerted} ALERTED ·{" "}
                        {routed.donors.accepted + routed.donors.completed} CAN
                        DONATE
                      </span>
                    </div>
                  ) : null}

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
              <CardContent className="p-0">
                <Empty className="py-10">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <ClipboardList className="size-4" />
                    </EmptyMedia>
                    <EmptyTitle>No blood requests found</EmptyTitle>
                    <EmptyDescription>
                      No blood requests match the current filter criteria.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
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
                    value={decision}
                    onValueChange={(value) =>
                      setDecision(value as ResponseStatus)
                    }
                  >
                    <SelectTrigger id="resp-decision" className="w-full">
                      <SelectValue placeholder="Select decision" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACCEPTED">Accept Request</SelectItem>
                      <SelectItem value="PARTIALLY_FULFILLED">
                        Partially Fulfill
                      </SelectItem>
                      <SelectItem value="FULFILLED">Mark Fulfilled</SelectItem>
                      <SelectItem value="REJECTED">Decline</SelectItem>
                    </SelectContent>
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
          <>
            <DonorResponsesPanel request={selectedRequest} />
            <RequestCoordinationPanel request={selectedRequest} />
          </>
        ) : null}
      </div>
    </div>
  );
}
