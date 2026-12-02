import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import {
  BLOOD_GROUP_LABELS,
  type DonationStatistics,
  type DonationType,
  type ExpiryRiskItem,
  type RequestFulfilmentAnalytics,
  type RequestUrgency,
} from "@/domain/types";

const DONATION_TYPE_LABELS: Record<DonationType, string> = {
  WHOLE_BLOOD: "Whole Blood",
  PLATELETS: "Platelets",
  PLASMA: "Plasma",
  DOUBLE_RED: "Double Red",
};

const URGENCY_ORDER: RequestUrgency[] = ["CRITICAL", "HIGH", "NORMAL"];

export function ExpiryAndFulfilmentPanels({
  expiryRisks,
  fulfilment,
  donationStats,
}: {
  expiryRisks: ExpiryRiskItem[];
  fulfilment: RequestFulfilmentAnalytics;
  donationStats: DonationStatistics;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Expiring &amp; Aging Inventory Insights</CardTitle>
          <CardDescription>
            Shelf-age risk derived from stock update cadence and outbound
            dispatch velocity.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {expiryRisks.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No active stock units to evaluate for aging risk.
            </p>
          ) : (
            expiryRisks.map((risk) => (
              <div
                key={risk.bloodGroup}
                className="flex items-start justify-between gap-3 rounded-sm border border-border bg-surface p-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold">
                      {BLOOD_GROUP_LABELS[risk.bloodGroup]}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {risk.unitsAvailable} units • {risk.daysSinceUpdate}d idle
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {risk.recommendation}
                  </p>
                </div>
                <Badge
                  variant={
                    risk.riskLevel === "HIGH"
                      ? "critical"
                      : risk.riskLevel === "MODERATE"
                        ? "warn"
                        : "ok"
                  }
                >
                  {risk.riskLevel}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Request Fulfilment by Urgency</CardTitle>
            <CardDescription>
              Fulfilment completion across emergency priority tiers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {URGENCY_ORDER.map((urgency) => {
              const bucket = fulfilment.byUrgency[urgency];
              const pct =
                bucket.total > 0
                  ? Math.round((bucket.fulfilled / bucket.total) * 100)
                  : 0;
              return (
                <div key={urgency} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-medium">{urgency}</span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {bucket.fulfilled}/{bucket.total} fulfilled ({bucket.unitsRequired}{" "}
                      units req.)
                    </span>
                  </div>
                  <ProgressBar
                    value={pct}
                    tone={urgency === "CRITICAL" ? "primary" : "ok"}
                  />
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Donation Statistics by Component</CardTitle>
            <CardDescription>
              Total {donationStats.totalUnits} units across{" "}
              {donationStats.totalDonations} donations (Repeat donor rate:{" "}
              {donationStats.repeatDonorRate}%).
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            {(Object.keys(DONATION_TYPE_LABELS) as DonationType[]).map(
              (type) => (
                <div
                  key={type}
                  className="rounded-sm border border-border bg-surface p-3"
                >
                  <div className="text-xs text-muted-foreground">
                    {DONATION_TYPE_LABELS[type]}
                  </div>
                  <div className="font-mono text-lg font-bold tabular-nums mt-0.5">
                    {donationStats.byType[type]}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                      units
                    </span>
                  </div>
                </div>
              ),
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
