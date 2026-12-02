"use client";

import * as React from "react";
import Link from "next/link";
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
  BLOOD_GROUP_LABELS,
  type BloodRequest,
  type OrganizationDashboard,
} from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import {
  bloodRequestRepository,
  campRepository,
  campaignRepository,
  donationRecordRepository,
  organizationRepository,
} from "@/lib/api/repositories";
import { JyotiDashboardBrief } from "@/features/assistant/jyoti-dashboard-brief";

export function DashboardOverview() {
  const [dashboard, setDashboard] = React.useState<OrganizationDashboard | null>(
    null,
  );
  const [requests, setRequests] = React.useState<BloodRequest[]>([]);
  const [phase2Counts, setPhase2Counts] = React.useState({
    upcomingCamps: 0,
    activeCampaigns: 0,
    donationsLogged: 0,
  });
  const [error, setError] = React.useState<{
    text: string;
    unauthorized: boolean;
  } | null>(null);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      campRepository.listCamps(),
      campaignRepository.listCampaigns({ status: "ACTIVE" }),
      donationRecordRepository.listDonations(),
    ]).then(([campsRes, campaignsRes, donationsRes]) => {
      if (!active) return;
      setPhase2Counts({
        upcomingCamps: campsRes.items.filter(
          (c) => c.status === "UPCOMING" || c.status === "ONGOING",
        ).length,
        activeCampaigns: campaignsRes.items.length,
        donationsLogged: donationsRes.items.length,
      });
    });

    Promise.all([
      organizationRepository.getDashboard(),
      bloodRequestRepository.listRequests({ status: "OPEN" }),
    ])
      .then(([dashData, reqData]) => {
        if (!active) return;
        setDashboard(dashData);
        setRequests(reqData.items);
      })
      .catch((err) => {
        if (!active) return;
        const unauthorized =
          err instanceof ApiError && (err.status === 401 || err.status === 403);
        setError({
          text:
            err instanceof ApiError
              ? err.message
              : "Failed to load organization dashboard.",
          unauthorized,
        });
      });

    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <AuthNotice message={error.text} isUnauthorized={error.unauthorized} />
    );
  }

  if (!dashboard) {
    return (
      <div className="text-sm text-muted-foreground">
        Loading organization dashboard...
      </div>
    );
  }

  const { organization, inventorySummary, requestsSummary, donorsSummary } =
    dashboard;
  const alertGroups =
    inventorySummary.lowOrCriticalGroups.length +
    inventorySummary.outOfStockGroups.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-sm border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold">{organization.name}</span>
            <VerificationBadge status={organization.verificationStatus} />
          </div>
          <p className="text-xs text-muted-foreground font-mono">
            {organization.type.replace("_", " ")} · {organization.city},{" "}
            {organization.state}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/camps">
            <Button size="sm" variant="outline">
              Camps ({phase2Counts.upcomingCamps})
            </Button>
          </Link>
          <Link href="/campaigns">
            <Button size="sm" variant="outline">
              Campaigns ({phase2Counts.activeCampaigns})
            </Button>
          </Link>
          <Link href="/reports">
            <Button size="sm" variant="outline">
              Reports ({phase2Counts.donationsLogged} donations)
            </Button>
          </Link>
          <Link href="/inventory">
            <Button size="sm" variant="outline">
              Update Inventory
            </Button>
          </Link>
          <Link href="/requests">
            <Button size="sm">View Requests</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Total Units Available</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums">
              {inventorySummary.totalUnitsAvailable}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Across 8 standard blood groups
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Low / Critical / Out</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums text-status-critical">
              {alertGroups}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Blood groups requiring attention
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Open Blood Requests</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums">
              {requestsSummary.openRequestsInPlatform}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            {requestsSummary.targetedOpenRequests} targeted ·{" "}
            {requestsSummary.totalResponsesSubmitted} responses sent
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Managed Donors</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums">
              {donorsSummary.managedDonorsCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Registered under your organization
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Blood Group Availability</CardTitle>
            <CardDescription>
              Live unit counts published to the RedHope coordination network.
            </CardDescription>
          </div>
          <Link href="/inventory">
            <Button size="sm" variant="outline">
              Manage Stock
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {inventorySummary.byBloodGroup.map((item) => (
            <div
              key={item.bloodGroup}
              className="rounded-sm border border-border bg-surface p-3 flex flex-col justify-between gap-2"
            >
              <span className="text-base font-bold font-mono">
                {BLOOD_GROUP_LABELS[item.bloodGroup]}
              </span>
              <div className="text-2xl font-semibold font-mono tabular-nums">
                {item.unitsAvailable}
              </div>
              <AvailabilityBadge status={item.status} />
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Open Blood Requests</CardTitle>
              <CardDescription>
                Latest open requests across the platform.
              </CardDescription>
            </div>
            <Link href="/requests">
              <Button size="sm" variant="ghost">
                All Requests
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {requests.slice(0, 5).map((req) => (
              <div
                key={req.id}
                className="flex items-center justify-between gap-3 px-5 py-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-primary">
                      {BLOOD_GROUP_LABELS[req.bloodGroup]}
                    </span>
                    <span className="text-sm font-medium truncate">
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
              <div className="px-5 py-6 text-xs text-muted-foreground">
                No open blood requests at the moment.
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Inventory Activity</CardTitle>
            <CardDescription>
              Latest stock adjustments recorded by your organization.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {dashboard.recentInventoryUpdates.map((entry) => (
              <div key={entry.id} className="px-5 py-3 flex flex-col gap-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold">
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
              <div className="px-5 py-6 text-xs text-muted-foreground">
                No inventory updates recorded yet.
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <JyotiDashboardBrief />
    </div>
  );
}
