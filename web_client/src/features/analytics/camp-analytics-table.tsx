import { CalendarHeart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CampAnalyticsItem, CampStatus } from "@/domain/types";

function campStatusVariant(
  status: CampStatus,
): "ok" | "info" | "warn" | "critical" | "default" {
  switch (status) {
    case "ONGOING":
      return "ok";
    case "UPCOMING":
      return "info";
    case "COMPLETED":
      return "default";
    case "DRAFT":
      return "warn";
    case "CANCELLED":
      return "critical";
  }
}

export function CampAnalyticsTable({ camps }: { camps: CampAnalyticsItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Advanced Donation Camp Analytics</CardTitle>
        <CardDescription>
          Capacity utilization, donor conversion efficiency, and units collected
          against camp targets.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {camps.length === 0 ? (
          <Empty className="py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarHeart className="size-4" />
              </EmptyMedia>
              <EmptyTitle>No donation camps yet</EmptyTitle>
              <EmptyDescription>
                Camp utilization and donor conversion analytics will appear once camps are recorded.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Camp</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Registrations</TableHead>
                <TableHead>Utilization</TableHead>
                <TableHead>Collected / Target</TableHead>
                <TableHead>Conversion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {camps.map((camp) => (
                <TableRow key={camp.id}>
                  <TableCell className="font-medium">{camp.title}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {camp.city}
                  </TableCell>
                  <TableCell>
                    <Badge variant={campStatusVariant(camp.status)}>
                      {camp.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {camp.registeredCount}/{camp.capacity}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {camp.utilizationRate}%
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {camp.collectedUnits}/{camp.targetUnits}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums font-semibold">
                    {camp.conversionRate}%
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
