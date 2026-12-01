"use client";

import * as React from "react";
import { AvailabilityBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BLOOD_GROUPS,
  type BloodGroup,
  type BloodInventoryItem,
  type InventoryHistoryEntry,
} from "@/domain/types";
import { inventoryRepository } from "@/lib/data/local-repositories";

export function InventoryManager() {
  const [inventory, setInventory] = React.useState<BloodInventoryItem[]>([]);
  const [history, setHistory] = React.useState<InventoryHistoryEntry[]>([]);
  const [selectedGroup, setSelectedGroup] = React.useState<BloodGroup>("O-");
  const [units, setUnits] = React.useState<string>("0");
  const [threshold, setThreshold] = React.useState<string>("6");
  const [reason, setReason] = React.useState<string>("");
  const [saving, setSaving] = React.useState(false);

  const loadData = React.useCallback(async () => {
    const [inv, hist] = await Promise.all([
      inventoryRepository.listInventory(),
      inventoryRepository.listHistory(),
    ]);
    setInventory(inv);
    setHistory(hist);
    const current = inv.find((i) => i.bloodGroup === selectedGroup);
    if (current) {
      setUnits(String(current.unitsAvailable));
      setThreshold(String(current.minimumThreshold));
    }
  }, [selectedGroup]);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      inventoryRepository.listInventory(),
      inventoryRepository.listHistory(),
    ]).then(([inv, hist]) => {
      if (!active) return;
      setInventory(inv);
      setHistory(hist);
      const current = inv.find((i) => i.bloodGroup === selectedGroup);
      if (current) {
        setUnits(String(current.unitsAvailable));
        setThreshold(String(current.minimumThreshold));
      }
    });
    return () => {
      active = false;
    };
  }, [selectedGroup]);

  function handleSelectGroup(group: BloodGroup) {
    setSelectedGroup(group);
    const found = inventory.find((i) => i.bloodGroup === group);
    if (found) {
      setUnits(String(found.unitsAvailable));
      setThreshold(String(found.minimumThreshold));
    }
  }

  async function handleUpdateStock(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await inventoryRepository.updateStock(
      selectedGroup,
      Number(units) || 0,
      Number(threshold) || 1,
      reason,
    );
    setReason("");
    await loadData();
    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Blood Group Availability</CardTitle>
            <CardDescription>
              Select a blood group to adjust units or review current thresholds.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Group</TableHead>
                  <TableHead>Units</TableHead>
                  <TableHead>Min Threshold</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventory.map((item) => (
                  <TableRow key={item.bloodGroup}>
                    <TableCell className="font-mono font-bold">
                      {item.bloodGroup}
                    </TableCell>
                    <TableCell className="font-mono tabular-nums">
                      {item.unitsAvailable}
                    </TableCell>
                    <TableCell className="font-mono tabular-nums text-muted-foreground">
                      {item.minimumThreshold}
                    </TableCell>
                    <TableCell>
                      <AvailabilityBadge status={item.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant={
                          selectedGroup === item.bloodGroup
                            ? "default"
                            : "outline"
                        }
                        onClick={() => handleSelectGroup(item.bloodGroup)}
                      >
                        Adjust
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <form onSubmit={handleUpdateStock}>
          <Card>
            <CardHeader>
              <CardTitle>Update Stock</CardTitle>
              <CardDescription>
                Changes are logged to the inventory audit history.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="inv-group">Blood Group</Label>
                <Select
                  id="inv-group"
                  value={selectedGroup}
                  onChange={(e) =>
                    handleSelectGroup(e.target.value as BloodGroup)
                  }
                >
                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-units">Units Available</Label>
                <Input
                  id="inv-units"
                  type="number"
                  min={0}
                  value={units}
                  onChange={(e) => setUnits(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-threshold">Minimum Alert Threshold</Label>
                <Input
                  id="inv-threshold"
                  type="number"
                  min={1}
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-reason">Update Reason</Label>
                <Input
                  id="inv-reason"
                  placeholder="e.g., Donor drive intake or hospital dispatch"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Stock Update"}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Inventory Update History</CardTitle>
          <CardDescription>
            Chronological log of all stock adjustments.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Group</TableHead>
                <TableHead>Change</TableHead>
                <TableHead>Delta</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Updated By</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-mono font-bold">
                    {entry.bloodGroup}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {entry.previousUnits} → {entry.newUnits}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                  </TableCell>
                  <TableCell>{entry.reason}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {entry.updatedBy}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {new Date(entry.updatedAt).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
