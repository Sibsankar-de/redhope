"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  ClipboardList,
  Droplets,
  Users,
} from "lucide-react";
import { AuthNotice } from "@/components/auth-notice";
import {
  AvailabilityBadge,
  RequestStatusBadge,
  UrgencyBadge,
  VerificationBadge,
} from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BLOOD_GROUP_LABELS, type AvailabilityStatus } from "@/domain/types";
import { JyotiDashboardBrief } from "@/features/assistant/jyoti-dashboard-brief";
import { cn } from "@/lib/utils";
import {
  getQueryErrorMessage,
  isUnauthorizedError,
} from "@/store/api/base-query";
import { useGetDashboardQuery } from "@/store/features/dashboard/dashboard-api";
import { useListRequestsQuery } from "@/store/features/requests/requests-slice";

const MATRIX_STATUS_STYLES: Record<AvailabilityStatus, string> = {
  AVAILABLE: "border-border bg-surface",
  LOW: "border-status-warn/40 bg-status-warn-bg/40",
  CRITICAL: "border-status-critical/40 bg-status-critical-bg/50",
  OUT_OF_STOCK: "border-status-critical/50 bg-status-critical-bg/60",
};

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-16 w-full rounded-xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-44 w-full rounded-xl" />
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

export function DashboardOverview() {
  const {
    data: dashboard,
    error: dashError,
    isLoading: dashLoading,
  } = useGetDashboardQuery();
  const { data: requestsData } = useListRequestsQuery({ status: "OPEN" });

  if (dashError) {
    return (
      <AuthNotice
        message={getQueryErrorMessage(
          dashError,
          "Failed to load organization dashboard.",
        )}
        isUnauthorized={isUnauthorizedError(dashError)}
      />
    );
  }

  if (dashLoading || !dashboard) {
    return <DashboardSkeleton />;
  }

  const requests = requestsData?.items ?? [];
  const { organization, inventorySummary, requestsSummary, donorsSummary } =
    dashboard;
  const alertGroups =
    inventorySummary.lowOrCriticalGroups.length +
    inventorySummary.outOfStockGroups.length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              {organization.name}
            </h2>
            <VerificationBadge status={organization.verificationStatus} />
          </div>
          <p className="text-xs text-muted-foreground font-mono">
            {organization.type.replace("_", " ")} · {organization.city},{" "}
            {organization.state}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button asChild size="sm" variant="outline">
            <Link href="/inventory">Update Inventory</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/requests">
              View Requests
              <ArrowUpRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card size="sm">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardDescription className="text-xs font-medium">
              Total Units Available
            </CardDescription>
            <span className="inline-flex size-7 items-center justify-center rounded-md bg-primary-subtle text-primary">
              <Droplets className="size-3.5" />
            </span>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-2xl font-bold font-mono tabular-nums tracking-tight text-foreground">
              {inventorySummary.totalUnitsAvailable}
            </div>
            <p className="text-xs text-muted-foreground">
              Across 8 blood groups
            </p>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardDescription className="text-xs font-medium">
              Shortage Alerts
            </CardDescription>
            <span className="inline-flex size-7 items-center justify-center rounded-md bg-status-critical-bg text-status-critical">
              <AlertTriangle className="size-3.5" />
            </span>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-2xl font-bold font-mono tabular-nums tracking-tight text-status-critical">
              {alertGroups}
            </div>
            <p className="text-xs text-muted-foreground">
              Low, critical, or out of stock
            </p>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardDescription className="text-xs font-medium">
              Open Blood Requests
            </CardDescription>
            <span className="inline-flex size-7 items-center justify-center rounded-md bg-status-info-bg text-status-info">
              <ClipboardList className="size-3.5" />
            </span>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-2xl font-bold font-mono tabular-nums tracking-tight text-foreground">
              {requestsSummary.openRequestsInPlatform}
            </div>
            <p className="text-xs text-muted-foreground">
              {requestsSummary.targetedOpenRequests} targeted ·{" "}
              {requestsSummary.totalResponsesSubmitted} sent
            </p>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardDescription className="text-xs font-medium">
              Managed Donors
            </CardDescription>
            <span className="inline-flex size-7 items-center justify-center rounded-md bg-status-ok-bg text-status-ok">
              <Users className="size-3.5" />
            </span>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-2xl font-bold font-mono tabular-nums tracking-tight text-foreground">
              {donorsSummary.managedDonorsCount}
            </div>
            <p className="text-xs text-muted-foreground">
              Registered under organization
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-border">
          <div>
            <CardTitle>Blood Group Availability</CardTitle>
            <CardDescription>
              Live unit counts published to the RedHope coordination network.
            </CardDescription>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href="/inventory">Manage Stock</Link>
          </Button>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-8">
          {inventorySummary.byBloodGroup.map((item) => (
            <div
              key={item.bloodGroup}
              className={cn(
                "rounded-lg border p-3.5 flex flex-col justify-between gap-2.5 transition-colors",
                MATRIX_STATUS_STYLES[item.status],
              )}
            >
              <span className="text-sm font-bold font-mono text-primary">
                {BLOOD_GROUP_LABELS[item.bloodGroup]}
              </span>
              <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
                {item.unitsAvailable}
              </div>
              <AvailabilityBadge status={item.status} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Tabs defaultValue="requests" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="requests">
              Open Requests ({requests.length})
            </TabsTrigger>
            <TabsTrigger value="activity">
              Recent Stock Activity ({dashboard.recentInventoryUpdates.length})
            </TabsTrigger>
          </TabsList>
          <Button asChild size="sm" variant="ghost">
            <Link href="/requests">View All Requests</Link>
          </Button>
        </div>

        <TabsContent value="requests">
          <Card>
            <CardContent className="divide-y divide-border p-0">
              {requests.slice(0, 6).map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-muted/40 transition-colors"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center rounded bg-primary-subtle px-1.5 py-0.5 font-mono text-xs font-bold text-primary">
                        {BLOOD_GROUP_LABELS[req.bloodGroup]}
                      </span>
                      <span className="text-sm font-medium text-foreground truncate">
                        {req.hospitalName || req.city}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono">
                      {req.unitsRequired} units · {req.patientName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <UrgencyBadge urgency={req.urgency} />
                    <RequestStatusBadge status={req.status} />
                  </div>
                </div>
              ))}
              {requests.length === 0 ? (
                <Empty className="py-10">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <ClipboardList className="size-4" />
                    </EmptyMedia>
                    <EmptyTitle>No open blood requests</EmptyTitle>
                    <EmptyDescription>
                      Incoming emergency and scheduled blood requests will appear here.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardContent className="divide-y divide-border p-0">
              {dashboard.recentInventoryUpdates.map((entry) => (
                <div
                  key={entry.id}
                  className="px-5 py-3.5 flex flex-col gap-0.5 hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {BLOOD_GROUP_LABELS[entry.bloodGroup]}:{" "}
                      {entry.previousUnits} → {entry.newUnits} (
                      {entry.changeDelta > 0
                        ? `+${entry.changeDelta}`
                        : entry.changeDelta}
                      )
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {new Date(entry.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {entry.reason || "Inventory update"}
                  </p>
                </div>
              ))}
              {dashboard.recentInventoryUpdates.length === 0 ? (
                <Empty className="py-10">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Droplets className="size-4" />
                    </EmptyMedia>
                    <EmptyTitle>No inventory updates yet</EmptyTitle>
                    <EmptyDescription>
                      Stock adjustments recorded by your organization will appear here.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <JyotiDashboardBrief />
    </div>
  );
}
