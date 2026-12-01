"use client";

import * as React from "react";
import Link from "next/link";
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
import type {
  ActivityItem,
  BloodInventoryItem,
  BloodRequest,
  Donor,
  OrganizationProfile,
} from "@/domain/types";
import {
  adminRepository,
  bloodRequestRepository,
  donorRepository,
  inventoryRepository,
  organizationRepository,
} from "@/lib/data/local-repositories";

export function DashboardOverview() {
  const [org, setOrg] = React.useState<OrganizationProfile | null>(null);
  const [inventory, setInventory] = React.useState<BloodInventoryItem[]>([]);
  const [requests, setRequests] = React.useState<BloodRequest[]>([]);
  const [donors, setDonors] = React.useState<Donor[]>([]);
  const [activity, setActivity] = React.useState<ActivityItem[]>([]);

  React.useEffect(() => {
    Promise.all([
      organizationRepository.getCurrentOrganization(),
      inventoryRepository.listInventory(),
      bloodRequestRepository.listRequests(),
      donorRepository.listDonors(),
      adminRepository.listActivity(),
    ]).then(([orgData, invData, reqData, donorData, actData]) => {
      setOrg(orgData);
      setInventory(invData);
      setRequests(reqData);
      setDonors(donorData);
      setActivity(actData);
    });
  }, []);

  const totalUnits = inventory.reduce((sum, item) => sum + item.unitsAvailable, 0);
  const alertGroups = inventory.filter(
    (item) => item.status === "critical" || item.status === "unavailable",
  ).length;
  const openRequests = requests.filter((r) => r.status === "open");
  const eligibleDonors = donors.filter((d) => d.eligibleToDonate).length;

  return (
    <div className="space-y-6">
      {org ? (
        <div className="flex flex-col gap-3 rounded-sm border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-semibold">{org.name}</span>
              <VerificationBadge status={org.verificationStatus} />
            </div>
            <p className="text-xs text-muted-foreground font-mono">
              {org.licenseNumber} · {org.city}, {org.state} · {org.operatingHours}
            </p>
          </div>
          <div className="flex items-center gap-2">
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
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Total Units Available</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums">
              {totalUnits}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Across 8 standard blood groups
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Critical / Out of Stock</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums text-status-critical">
              {alertGroups}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Blood groups requiring restock
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Open Blood Requests</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums">
              {openRequests.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Awaiting organization response
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Eligible Donors</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums">
              {eligibleDonors}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-muted-foreground">
            Of {donors.length} registered donors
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
          {inventory.map((item) => (
            <div
              key={item.bloodGroup}
              className="rounded-sm border border-border bg-surface p-3 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-bold font-mono">
                  {item.bloodGroup}
                </span>
              </div>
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
              <CardTitle>Incoming Blood Requests</CardTitle>
              <CardDescription>
                Latest emergency and scheduled requests.
              </CardDescription>
            </div>
            <Link href="/requests">
              <Button size="sm" variant="ghost">
                All Requests
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {requests.slice(0, 4).map((req) => (
              <div
                key={req.id}
                className="flex items-center justify-between gap-3 px-5 py-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-primary">
                      {req.bloodGroup}
                    </span>
                    <span className="text-sm font-medium truncate">
                      {req.hospitalName}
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Organization Activity</CardTitle>
            <CardDescription>
              Recent inventory, donor, request, and verification events.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {activity.slice(0, 6).map((item) => (
              <div key={item.id} className="px-5 py-3 flex flex-col gap-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase text-muted-foreground">
                    {item.category}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {new Date(item.timestamp).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-foreground">{item.summary}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
