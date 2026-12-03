"use client";

import * as React from "react";
import { Droplets } from "lucide-react";
import { toast } from "sonner";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BLOOD_GROUP_LABELS,
  BLOOD_GROUPS,
  type BloodGroup,
} from "@/domain/types";
import {
  getQueryErrorMessage,
  isUnauthorizedError,
} from "@/store/api/base-query";
import {
  setAdjustDialogOpen,
  setSelectedBloodGroup,
  useGetMyInventoryQuery,
  useListInventoryHistoryQuery,
  useUpdateBloodGroupMutation,
} from "@/store/features/inventory/inventory-slice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export function InventoryManager() {
  const dispatch = useAppDispatch();
  const { selectedGroup, adjustDialogOpen } = useAppSelector(
    (state) => state.inventory,
  );
  const { data: invData, error: invError } = useGetMyInventoryQuery();
  const { data: histData } = useListInventoryHistoryQuery();
  const [updateBloodGroup, { isLoading: saving }] =
    useUpdateBloodGroupMutation();

  const inventory = React.useMemo(() => invData?.items ?? [], [invData]);
  const history = histData?.items ?? [];

  const [unitsDraft, setUnitsDraft] = React.useState<string | null>(null);
  const [reason, setReason] = React.useState<string>("");

  const currentItem = inventory.find((i) => i.bloodGroup === selectedGroup);
  const units =
    unitsDraft ?? (currentItem ? String(currentItem.unitsAvailable) : "0");

  function openAdjustDialog(group: BloodGroup) {
    dispatch(setSelectedBloodGroup(group));
    setUnitsDraft(null);
    dispatch(setAdjustDialogOpen(true));
  }

  async function handleUpdateStock(e: React.FormEvent) {
    e.preventDefault();
    try {
      await updateBloodGroup({
        bloodGroup: selectedGroup,
        unitsAvailable: Math.max(0, Number(units) || 0),
        reason,
      }).unwrap();
      setReason("");
      dispatch(setAdjustDialogOpen(false));
      toast.success(
        `Updated ${BLOOD_GROUP_LABELS[selectedGroup]} stock successfully.`,
      );
    } catch (err) {
      toast.error(getQueryErrorMessage(err, "Failed to update stock."));
    }
  }

  if (invError && inventory.length === 0) {
    return (
      <AuthNotice
        message={getQueryErrorMessage(invError, "Failed to load inventory.")}
        isUnauthorized={isUnauthorizedError(invError)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="stock" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="stock">
              Current Stock ({inventory.length})
            </TabsTrigger>
            <TabsTrigger value="history">
              Update History ({history.length})
            </TabsTrigger>
          </TabsList>

          <Dialog
            open={adjustDialogOpen}
            onOpenChange={(open) => dispatch(setAdjustDialogOpen(open))}
          >
            <DialogTrigger asChild>
              <Button size="sm">Update Stock</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Update Blood Stock</DialogTitle>
                <DialogDescription>
                  Changes are persisted and logged to inventory history.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleUpdateStock} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="inv-group">Blood Group</Label>
                  <Select
                    value={selectedGroup}
                    onValueChange={(value) => {
                      const g = value as BloodGroup;
                      dispatch(setSelectedBloodGroup(g));
                      setUnitsDraft(null);
                    }}
                  >
                    <SelectTrigger id="inv-group" className="w-full font-mono">
                      <SelectValue placeholder="Select blood group" />
                    </SelectTrigger>
                    <SelectContent>
                      {BLOOD_GROUPS.map((group) => (
                        <SelectItem
                          key={group}
                          value={group}
                          className="font-mono"
                        >
                          {BLOOD_GROUP_LABELS[group]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inv-units">Units Available</Label>
                  <Input
                    id="inv-units"
                    type="number"
                    min={0}
                    value={units}
                    onChange={(e) => setUnitsDraft(e.target.value)}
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

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => dispatch(setAdjustDialogOpen(false))}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Stock Update"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <TabsContent value="stock">
          <Card>
            <CardHeader>
              <CardTitle>Blood Group Availability</CardTitle>
              <CardDescription>
                Select a blood group to adjust units available. Status is
                computed automatically.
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
                      <TableCell className="font-mono font-bold text-primary">
                        {BLOOD_GROUP_LABELS[item.bloodGroup]}
                      </TableCell>
                      <TableCell className="font-mono tabular-nums font-semibold">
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
                          variant="outline"
                          onClick={() => openAdjustDialog(item.bloodGroup)}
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
        </TabsContent>

        <TabsContent value="history">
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
                      <TableCell colSpan={6} className="p-0">
                        <Empty className="py-10">
                          <EmptyHeader>
                            <EmptyMedia variant="icon">
                              <Droplets className="size-4" />
                            </EmptyMedia>
                            <EmptyTitle>No inventory history yet</EmptyTitle>
                            <EmptyDescription>
                              Adjust a blood group stock level to start logging history.
                            </EmptyDescription>
                          </EmptyHeader>
                        </Empty>
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
