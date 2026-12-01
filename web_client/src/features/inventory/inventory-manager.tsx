"use client";

import * as React from "react";
import { AuthNotice } from "@/components/auth-notice";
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
  BLOOD_GROUP_LABELS,
  BLOOD_GROUPS,
  type BloodGroup,
  type BloodInventoryItem,
  type InventoryHistoryEntry,
} from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import { inventoryRepository } from "@/lib/api/repositories";

export function InventoryManager() {
  const [inventory, setInventory] = React.useState<BloodInventoryItem[]>([]);
  const [history, setHistory] = React.useState<InventoryHistoryEntry[]>([]);
  const [selectedGroup, setSelectedGroup] = React.useState<BloodGroup>("O_NEG");
  const [units, setUnits] = React.useState<string>("0");
  const [reason, setReason] = React.useState<string>("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<{
    text: string;
    unauthorized: boolean;
  } | null>(null);

  const loadData = React.useCallback(async (group: BloodGroup) => {
    const [invRes, histRes] = await Promise.all([
      inventoryRepository.getMyInventory(),
      inventoryRepository.listHistory(),
    ]);
    setInventory(invRes.items);
    setHistory(histRes.items);
    const current = invRes.items.find((i) => i.bloodGroup === group);
    if (current) {
      setUnits(String(current.unitsAvailable));
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      inventoryRepository.getMyInventory(),
      inventoryRepository.listHistory(),
    ])
      .then(([invRes, histRes]) => {
        if (!active) return;
        setInventory(invRes.items);
        setHistory(histRes.items);
        const current = invRes.items.find(
          (i) => i.bloodGroup === selectedGroup,
        );
        if (current) {
          setUnits(String(current.unitsAvailable));
        }
      })
      .catch((err) => {
        if (!active) return;
        const unauthorized =
          err instanceof ApiError && (err.status === 401 || err.status === 403);
        setError({
          text:
            err instanceof ApiError
              ? err.message
              : "Failed to load inventory.",
          unauthorized,
        });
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
    }
  }

  async function handleUpdateStock(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await inventoryRepository.updateBloodGroup(
        selectedGroup,
        Math.max(0, Number(units) || 0),
        reason,
      );
      setReason("");
      await loadData(selectedGroup);
    } catch (err) {
      setError({
        text:
          err instanceof ApiError ? err.message : "Failed to update stock.",
        unauthorized: false,
      });
    } finally {
      setSaving(false);
    }
  }

  if (error && inventory.length === 0) {
    return (
      <AuthNotice message={error.text} isUnauthorized={error.unauthorized} />
    );
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-sm border border-status-critical/40 bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
          {error.text}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Blood Group Availability</CardTitle>
            <CardDescription>
              Select a blood group to update units available. Status is computed
              automatically by the backend.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Group</TableHead>
                  <TableHead>Units</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventory.map((item) => (
                  <TableRow key={item.bloodGroup}>
                    <TableCell className="font-mono font-bold">
                      {BLOOD_GROUP_LABELS[item.bloodGroup]}
                    </TableCell>
                    <TableCell className="font-mono tabular-nums">
                      {item.unitsAvailable}
                    </TableCell>
                    <TableCell>
                      <AvailabilityBadge status={item.status} />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {new Date(item.updatedAt).toLocaleString()}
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
                Changes are persisted and logged to inventory history.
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
                      {BLOOD_GROUP_LABELS[group]}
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
                    {BLOOD_GROUP_LABELS[entry.bloodGroup]}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {entry.previousUnits} → {entry.newUnits}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {entry.changeDelta > 0
                      ? `+${entry.changeDelta}`
                      : entry.changeDelta}
                  </TableCell>
                  <TableCell>{entry.reason || "—"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {entry.updatedBy?.name ?? entry.updatedById}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {new Date(entry.createdAt).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
              {history.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground py-8"
                  >
                    No inventory history recorded yet.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
