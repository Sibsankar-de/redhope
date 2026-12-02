"use client";

import * as React from "react";
import { AuthNotice } from "@/components/auth-notice";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatAnalyticsCsv } from "@/domain/analytics";
import type { OrganizationAnalyticsReport } from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import { analyticsRepository } from "@/lib/api/repositories";
import { AvailabilityTrendsTable } from "./availability-trends-table";
import { CampAnalyticsTable } from "./camp-analytics-table";
import { ExpiryAndFulfilmentPanels } from "./expiry-and-fulfilment-panels";
import { PerformanceScorecard } from "./performance-scorecard";

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function AnalyticsWorkspace() {
  const [report, setReport] = React.useState<OrganizationAnalyticsReport | null>(
    null,
  );
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadAnalytics = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await analyticsRepository.getOrganizationAnalytics();
      setReport(data);
      setAuthError(null);
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.status === 401 || err.status === 403)
      ) {
        setAuthError(err.message);
      } else {
        setAuthError("Unable to load organization analytics.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    analyticsRepository
      .getOrganizationAnalytics()
      .then((data) => {
        if (!active) return;
        setReport(data);
        setAuthError(null);
      })
      .catch((err) => {
        if (!active) return;
        if (
          err instanceof ApiError &&
          (err.status === 401 || err.status === 403)
        ) {
          setAuthError(err.message);
        } else {
          setAuthError("Unable to load organization analytics.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (authError) {
    return (
      <AuthNotice
        title="Organization Analytics Unavailable"
        message={authError}
        isUnauthorized
      />
    );
  }

  if (loading || !report) {
    return (
      <Card>
        <CardContent className="text-xs text-muted-foreground">
          Computing organization analytics and trend insights...
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-border bg-surface px-4 py-3">
        <div className="text-xs text-muted-foreground">
          Snapshot for{" "}
          <span className="font-semibold text-foreground">
            {report.organizationName}
          </span>{" "}
          • Generated{" "}
          <span className="font-mono">
            {new Date(report.generatedAt).toLocaleString()}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadTextFile(
                "redhope-analytics-trends.csv",
                formatAnalyticsCsv(report),
                "text/csv",
              )
            }
          >
            Export Movement CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              downloadTextFile(
                "redhope-analytics-report.json",
                JSON.stringify(report, null, 2),
                "application/json",
              )
            }
          >
            Export Full JSON
          </Button>
          <Button size="sm" onClick={() => void loadAnalytics()}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">
              Fulfilment Rate
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {report.fulfilmentAnalytics.fulfilmentRate}%
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              {report.fulfilmentAnalytics.fulfilledCount} of{" "}
              {report.fulfilmentAnalytics.totalRequests} requests fulfilled
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">
              Net Inventory Change
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {report.movementSummary.netChange > 0
                ? `+${report.movementSummary.netChange}`
                : report.movementSummary.netChange}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              Across {report.movementSummary.totalEvents} audit events
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">
              Eligible Active Donors
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {report.eligibleDonorsCount}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              Repeat donor rate: {report.donationStats.repeatDonorRate}%
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">
              Active Campaigns
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {report.activeCampaignsCount}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              {report.campAnalytics.length} donation camps tracked
            </div>
          </CardContent>
        </Card>
      </div>

      <PerformanceScorecard score={report.performanceScore} />

      <AvailabilityTrendsTable
        trends={report.availabilityTrends}
        movementSummary={report.movementSummary}
      />

      <ExpiryAndFulfilmentPanels
        expiryRisks={report.expiryRisks}
        fulfilment={report.fulfilmentAnalytics}
        donationStats={report.donationStats}
      />

      <CampAnalyticsTable camps={report.campAnalytics} />
    </div>
  );
}
