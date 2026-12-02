import { AvailabilityBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BLOOD_GROUP_LABELS,
  type BloodAvailabilityTrendPoint,
  type InventoryMovementSummary,
} from "@/domain/types";

export function AvailabilityTrendsTable({
  trends,
  movementSummary,
}: {
  trends: BloodAvailabilityTrendPoint[];
  movementSummary: InventoryMovementSummary;
}) {
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-4">
        <div>
          <CardTitle>Blood Availability Trends &amp; Inventory Movement</CardTitle>
          <CardDescription>
            Stock inflows, dispatches, net movement, and 48-hour data freshness
            status per blood group.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="ok">+{movementSummary.totalRestocked} Restocked</Badge>
          <Badge variant="info">-{movementSummary.totalDispatched} Dispatched</Badge>
          <Badge variant={movementSummary.staleGroupsCount > 0 ? "warn" : "ok"}>
            {movementSummary.staleGroupsCount} Stale (&gt;48h)
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Group</TableHead>
              <TableHead>Current Units</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Restocked</TableHead>
              <TableHead>Dispatched</TableHead>
              <TableHead>Net Delta</TableHead>
              <TableHead>Freshness</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trends.map((point) => (
              <TableRow key={point.bloodGroup}>
                <TableCell className="font-mono font-semibold">
                  {BLOOD_GROUP_LABELS[point.bloodGroup]}
                </TableCell>
                <TableCell className="font-mono tabular-nums">
                  {point.currentUnits}
                </TableCell>
                <TableCell>
                  <AvailabilityBadge status={point.status} />
                </TableCell>
                <TableCell className="font-mono tabular-nums text-status-ok">
                  +{point.restockedUnits}
                </TableCell>
                <TableCell className="font-mono tabular-nums text-muted-foreground">
                  -{point.dispatchedUnits}
                </TableCell>
                <TableCell className="font-mono tabular-nums">
                  {point.netDelta > 0
                    ? `+${point.netDelta}`
                    : String(point.netDelta)}
                </TableCell>
                <TableCell>
                  <Badge variant={point.isStale ? "warn" : "ok"}>
                    {point.isStale ? "STALE" : "FRESH"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
