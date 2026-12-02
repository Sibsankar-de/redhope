"use client";

import * as React from "react";
import { AuthNotice } from "@/components/auth-notice";
import { AvailabilityBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDonorEligibility } from "@/domain/blood";
import {
  BLOOD_GROUP_LABELS,
  BLOOD_GROUPS,
  type BloodInventoryItem,
  type BloodRequest,
  type Campaign,
  type DonationCamp,
  type DonationRecord,
  type Donor,
} from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import {
  bloodRequestRepository,
  campRepository,
  campaignRepository,
  donationRecordRepository,
  donorRepository,
  organizationRepository,
} from "@/lib/api/repositories";

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ReportsView() {
  const [inventory, setInventory] = React.useState<BloodInventoryItem[]>([]);
  const [requests, setRequests] = React.useState<BloodRequest[]>([]);
  const [donors, setDonors] = React.useState<Donor[]>([]);
  const [donations, setDonations] = React.useState<DonationRecord[]>([]);
  const [camps, setCamps] = React.useState<DonationCamp[]>([]);
  const [campaigns, setCampaigns] = React.useState<Campaign[]>([]);
  const [authError, setAuthError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;

    Promise.all([
      campRepository.listCamps(),
      campaignRepository.listCampaigns(),
      donationRecordRepository.listDonations(),
    ]).then(([campRes, cmpRes, donRecRes]) => {
      if (!active) return;
      setCamps(campRes.items);
      setCampaigns(cmpRes.items);
      setDonations(donRecRes.items);
    });

    Promise.all([
      organizationRepository.getDashboard(),
      bloodRequestRepository.listRequests(),
      donorRepository.listDonors(),
    ])
      .then(([dash, reqRes, dnrRes]) => {
        if (!active) return;
        setInventory(dash.inventorySummary.byBloodGroup);
        setRequests(reqRes.items);
        setDonors(dnrRes.items);
        setAuthError(null);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          setAuthError(err.message);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const totalRequests = requests.length;
  const fulfilledRequests = requests.filter(
    (r) => r.status === "FULFILLED",
  ).length;
  const fulfilmentRate =
    totalRequests > 0 ? Math.round((fulfilledRequests / totalRequests) * 100) : 0;

  const totalUnitsCollected = donations.reduce((sum, d) => sum + d.units, 0);
  const eligibleDonorsCount = donors.filter(
    (d) => d.isAvailable && getDonorEligibility(d.lastDonationDate).eligible,
  ).length;

  const totalCampRegistrations = camps.reduce(
    (sum, c) => sum + c.registeredCount,
    0,
  );
  const totalCampUnits = camps.reduce((sum, c) => sum + c.collectedUnits, 0);
  const campConversionRate =
    totalCampRegistrations > 0
      ? Math.round((totalCampUnits / totalCampRegistrations) * 100)
      : 0;

  const bloodGroupMatrix = BLOOD_GROUPS.map((group) => {
    const inv = inventory.find((i) => i.bloodGroup === group);
    const openUnits = requests
      .filter((r) => r.bloodGroup === group && r.status === "OPEN")
      .reduce((sum, r) => sum + r.unitsRequired, 0);
    const groupDonors = donors.filter(
      (d) =>
        d.bloodGroup === group &&
        d.isAvailable &&
        getDonorEligibility(d.lastDonationDate).eligible,
    ).length;
    const collectedUnits = donations
      .filter((d) => d.bloodGroup === group)
      .reduce((sum, d) => sum + d.units, 0);

    return {
      group,
      unitsAvailable: inv?.unitsAvailable ?? 0,
      status: inv?.status ?? "OUT_OF_STOCK",
      openUnits,
      eligibleDonors: groupDonors,
      collectedUnits,
    };
  });

  function handleExportCsv() {
    const headers = [
      "BloodGroup",
      "UnitsAvailable",
      "InventoryStatus",
      "OpenRequestUnits",
      "EligibleDonors",
      "CollectedDonationUnits",
    ];
    const rows = bloodGroupMatrix.map((row) =>
      [
        BLOOD_GROUP_LABELS[row.group],
        row.unitsAvailable,
        row.status,
        row.openUnits,
        row.eligibleDonors,
        row.collectedUnits,
      ].join(","),
    );
    downloadTextFile(
      "redhope-operational-report.csv",
      [headers.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8",
    );
  }

  function handleExportJson() {
    const payload = {
      generatedAt: new Date().toISOString(),
      kpis: {
        totalRequests,
        fulfilledRequests,
        fulfilmentRate,
        totalUnitsCollected,
        eligibleDonorsCount,
        campConversionRate,
      },
      bloodGroupMatrix,
      camps,
      campaigns,
    };
    downloadTextFile(
      "redhope-operational-report.json",
      JSON.stringify(payload, null, 2),
      "application/json",
    );
  }

  return (
    <div className="space-y-6">
      {authError ? <AuthNotice message={authError} isUnauthorized /> : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-border bg-surface p-4">
        <div>
          <div className="text-sm font-semibold">
            Operational Performance Snapshot
          </div>
          <div className="text-xs text-muted-foreground">
            Consolidated supply, request fulfilment, donor readiness, and camp
            yield metrics.
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleExportCsv}>
            Export CSV
          </Button>
          <Button size="sm" onClick={handleExportJson}>
            Export JSON
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Request Fulfilment Rate</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums">
              {fulfilmentRate}%
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-1 space-y-2">
            <ProgressBar value={fulfilmentRate} max={100} tone="ok" />
            <p className="text-xs text-muted-foreground">
              {fulfilledRequests} of {totalRequests} requests fulfilled
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Donations Logged</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums">
              {totalUnitsCollected} units
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-1 text-xs text-muted-foreground">
            Across {donations.length} verified donation records
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Eligible Available Donors</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums">
              {eligibleDonorsCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-1 text-xs text-muted-foreground">
            Out of {donors.length} registered donors
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b-0 pb-1">
            <CardDescription>Camp Yield Conversion</CardDescription>
            <CardTitle className="text-2xl font-mono tabular-nums">
              {campConversionRate}%
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-1 text-xs text-muted-foreground">
            {totalCampUnits} units from {totalCampRegistrations} registrations
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Blood Group Supply vs. Demand</CardTitle>
          <CardDescription>
            Inventory stock compared against open request demand and eligible
            donor capacity.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Blood Group</TableHead>
                <TableHead>Inventory Units</TableHead>
                <TableHead>Stock Status</TableHead>
                <TableHead>Open Demand (Units)</TableHead>
                <TableHead>Eligible Donors</TableHead>
                <TableHead>Logged Donations</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bloodGroupMatrix.map((row) => (
                <TableRow key={row.group}>
                  <TableCell className="font-mono font-bold text-primary">
                    {BLOOD_GROUP_LABELS[row.group]}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {row.unitsAvailable}
                  </TableCell>
                  <TableCell>
                    <AvailabilityBadge status={row.status} />
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {row.openUnits}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {row.eligibleDonors}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {row.collectedUnits}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Donation Camp Performance</CardTitle>
            <CardDescription>
              Registrations vs units collected across scheduled camps.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {camps.map((camp) => (
              <div key={camp.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{camp.title}</span>
                  <span className="font-mono text-muted-foreground">
                    {camp.collectedUnits} / {camp.targetUnits} units
                  </span>
                </div>
                <ProgressBar
                  value={camp.collectedUnits}
                  max={camp.targetUnits}
                  tone={
                    camp.collectedUnits >= camp.targetUnits ? "ok" : "primary"
                  }
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Campaign Target Progress</CardTitle>
            <CardDescription>
              Active and planned community drive unit goals.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {campaigns.map((cmp) => (
              <div key={cmp.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{cmp.title}</span>
                  <span className="font-mono text-muted-foreground">
                    {cmp.achievedUnits} / {cmp.targetUnits} units
                  </span>
                </div>
                <ProgressBar
                  value={cmp.achievedUnits}
                  max={cmp.targetUnits}
                  tone={cmp.achievedUnits >= cmp.targetUnits ? "ok" : "warn"}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
