import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type {
  ExternalDataSource,
  ExternalSourceStatus,
  RegionalCoverageTier,
  RegionalOutreachZone,
} from "@/domain/types";

function sourceStatusVariant(
  status: ExternalSourceStatus,
): "ok" | "warn" | "critical" {
  switch (status) {
    case "CONNECTED":
      return "ok";
    case "DEGRADED":
      return "warn";
    case "DISCONNECTED":
      return "critical";
  }
}

function coverageTierLabel(tier: RegionalCoverageTier): string {
  switch (tier) {
    case "RURAL_UNDERSERVED":
      return "Rural / Underserved";
    case "SEMI_URBAN":
      return "Semi-Urban";
    case "URBAN":
      return "Urban";
  }
}

export function IntegrationsAndOutreachPanels({
  sources,
  zones,
  onSyncSource,
  onToggleSource,
}: {
  sources: ExternalDataSource[];
  zones: RegionalOutreachZone[];
  onSyncSource: (id: string) => Promise<void>;
  onToggleSource: (id: string, isEnabled: boolean) => Promise<void>;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Authorized Blood Sources &amp; Government Feeds</CardTitle>
          <CardDescription>
            Sync status for government healthcare platforms, state blood
            councils, and hospital LIMS feeds.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {sources.map((src) => (
            <div
              key={src.id}
              className="rounded-sm border border-border bg-surface p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{src.name}</div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {src.endpointLabel}
                  </div>
                </div>
                <Badge variant={sourceStatusVariant(src.status)}>
                  {src.status}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
                <span className="font-mono tabular-nums">
                  {src.recordsSynced} records • Freshness:{" "}
                  {src.freshnessMinutes}m ago
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void onSyncSource(src.id)}
                    disabled={!src.isEnabled}
                  >
                    Sync Now
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      void onToggleSource(src.id, !src.isEnabled)
                    }
                  >
                    {src.isEnabled ? "Disable" : "Enable"}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Regional Expansion &amp; Rural Outreach</CardTitle>
          <CardDescription>
            Coverage across urban, semi-urban, and underserved rural regions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {zones.map((zone) => (
            <div
              key={zone.id}
              className="rounded-sm border border-border bg-surface p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{zone.regionName}</div>
                  <div className="text-xs text-muted-foreground">
                    {zone.state} • {coverageTierLabel(zone.coverageTier)}
                  </div>
                </div>
                <Badge
                  variant={
                    zone.priorityLevel === "HIGH"
                      ? "critical"
                      : zone.priorityLevel === "MEDIUM"
                        ? "warn"
                        : "default"
                  }
                >
                  {zone.priorityLevel} PRIORITY
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-xs tabular-nums">
                <div className="rounded-xs border border-border bg-surface-elevated px-2.5 py-1.5">
                  <div className="text-[10px] text-muted-foreground">CAMPS</div>
                  <div className="font-semibold">{zone.activeCampsCount}</div>
                </div>
                <div className="rounded-xs border border-border bg-surface-elevated px-2.5 py-1.5">
                  <div className="text-[10px] text-muted-foreground">
                    PARTNERS
                  </div>
                  <div className="font-semibold">{zone.partnerOrgsCount}</div>
                </div>
                <div className="rounded-xs border border-border bg-surface-elevated px-2.5 py-1.5">
                  <div className="text-[10px] text-muted-foreground">
                    REACHED
                  </div>
                  <div className="font-semibold">
                    {zone.populationReached.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
