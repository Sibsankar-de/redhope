"use client";

import * as React from "react";
import { ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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
  type CreateDonationRecordInput,
  type DonationRecord,
  type DonationType,
  type Donor,
} from "@/domain/types";
import { donationRecordRepository } from "@/lib/api/repositories";

const DONATION_TYPE_LABELS: Record<DonationType, string> = {
  WHOLE_BLOOD: "Whole Blood",
  PLATELETS: "Platelets",
  PLASMA: "Plasma",
  DOUBLE_RED: "Double Red",
};

function todayDateInput(): string {
  return new Date().toISOString().slice(0, 10);
}

export function DonationLedger({ donors }: { donors: Donor[] }) {
  const [records, setRecords] = React.useState<DonationRecord[]>([]);
  const [groupFilter, setGroupFilter] = React.useState<string>("ALL");
  const [query, setQuery] = React.useState<string>("");
  const [saving, setSaving] = React.useState(false);

  const [selectedDonorId, setSelectedDonorId] = React.useState<string>("");
  const [donorName, setDonorName] = React.useState<string>("");
  const [bloodGroup, setBloodGroup] = React.useState<BloodGroup>("O_POS");
  const [donationType, setDonationType] =
    React.useState<DonationType>("WHOLE_BLOOD");
  const [units, setUnits] = React.useState<string>("1");
  const [donationDate, setDonationDate] = React.useState<string>(
    todayDateInput(),
  );
  const [verifiedBy, setVerifiedBy] = React.useState<string>("Dr. Kavita Iyer");
  const [notes, setNotes] = React.useState<string>("");

  const loadRecords = React.useCallback(async () => {
    const res = await donationRecordRepository.listDonations({
      bloodGroup:
        groupFilter === "ALL" ? undefined : (groupFilter as BloodGroup),
      q: query.trim() || undefined,
    });
    setRecords(res.items);
  }, [groupFilter, query]);

  React.useEffect(() => {
    let active = true;
    donationRecordRepository
      .listDonations({
        bloodGroup:
          groupFilter === "ALL" ? undefined : (groupFilter as BloodGroup),
        q: query.trim() || undefined,
      })
      .then((res) => {
        if (active) setRecords(res.items);
      })
      .catch(() => {
        // Fallback store handles local records
      });
    return () => {
      active = false;
    };
  }, [groupFilter, query]);

  function handleSelectDonor(id: string) {
    setSelectedDonorId(id);
    const found = donors.find((d) => d.id === id);
    if (found) {
      setDonorName(found.fullName);
      setBloodGroup(found.bloodGroup);
    }
  }

  async function handleCreateRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!donorName.trim() || !verifiedBy.trim()) return;
    setSaving(true);
    try {
      const payload: CreateDonationRecordInput = {
        donorId: selectedDonorId || null,
        donorName: donorName.trim(),
        bloodGroup,
        donationType,
        units: Math.max(1, Number(units) || 1),
        donationDate,
        verifiedBy: verifiedBy.trim(),
        notes: notes.trim() || undefined,
      };
      await donationRecordRepository.createDonation(payload);
      setSelectedDonorId("");
      setDonorName("");
      setUnits("1");
      setNotes("");
      await loadRecords();
    } finally {
      setSaving(false);
    }
  }

  const totalUnits = records.reduce((sum, r) => sum + r.units, 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Donation Records</CardTitle>
            <CardDescription>
              {records.length} logged donations ·{" "}
              <span className="font-mono font-semibold text-foreground">
                {totalUnits} units
              </span>{" "}
              collected
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search donor, camp, verifier..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-48"
            />
            <Select value={groupFilter} onValueChange={setGroupFilter}>
              <SelectTrigger
                className="w-32"
                aria-label="Filter donations by blood group"
              >
                <SelectValue placeholder="All Groups" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Groups</SelectItem>
                {BLOOD_GROUPS.map((g) => (
                  <SelectItem key={g} value={g} className="font-mono">
                    {BLOOD_GROUP_LABELS[g]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Donor</TableHead>
                <TableHead>Group</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Units</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Verified By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((rec) => (
                <TableRow key={rec.id}>
                  <TableCell>
                    <div className="font-medium">{rec.donorName}</div>
                    {rec.campTitle ? (
                      <div className="text-xs text-muted-foreground">
                        {rec.campTitle}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell className="font-mono font-bold text-primary">
                    {BLOOD_GROUP_LABELS[rec.bloodGroup]}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {DONATION_TYPE_LABELS[rec.donationType]}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {rec.units}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {new Date(rec.donationDate).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {rec.verifiedBy}
                  </TableCell>
                </TableRow>
              ))}
              {records.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="p-0">
                    <Empty className="py-10">
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <ClipboardList className="size-4" />
                        </EmptyMedia>
                        <EmptyTitle>No donation records found</EmptyTitle>
                        <EmptyDescription>
                          No donation records match the current filter.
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

      <form onSubmit={handleCreateRecord}>
        <Card>
          <CardHeader>
            <CardTitle>Log Donation Record</CardTitle>
            <CardDescription>
              Record a completed blood donation for audit and donor history.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {donors.length > 0 ? (
              <div className="space-y-1.5">
                <Label htmlFor="rec-donor-select">
                  Select Registered Donor (Optional)
                </Label>
                <Select
                  value={selectedDonorId || "WALK_IN"}
                  onValueChange={(value) =>
                    handleSelectDonor(value === "WALK_IN" ? "" : value)
                  }
                >
                  <SelectTrigger id="rec-donor-select" className="w-full">
                    <SelectValue placeholder="Walk-in / Custom Donor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WALK_IN">
                      Walk-in / Custom Donor
                    </SelectItem>
                    {donors.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.fullName} ({BLOOD_GROUP_LABELS[d.bloodGroup]})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="rec-donor-name">Donor Name</Label>
              <Input
                id="rec-donor-name"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rec-group">Blood Group</Label>
                <Select
                  value={bloodGroup}
                  onValueChange={(value) => setBloodGroup(value as BloodGroup)}
                >
                  <SelectTrigger id="rec-group" className="w-full font-mono">
                    <SelectValue placeholder="Select blood group" />
                  </SelectTrigger>
                  <SelectContent>
                    {BLOOD_GROUPS.map((g) => (
                      <SelectItem key={g} value={g} className="font-mono">
                        {BLOOD_GROUP_LABELS[g]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-type">Component</Label>
                <Select
                  value={donationType}
                  onValueChange={(value) =>
                    setDonationType(value as DonationType)
                  }
                >
                  <SelectTrigger id="rec-type" className="w-full">
                    <SelectValue placeholder="Select component" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(DONATION_TYPE_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="rec-units">Units</Label>
                <Input
                  id="rec-units"
                  type="number"
                  min={1}
                  max={4}
                  value={units}
                  onChange={(e) => setUnits(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-date">Date</Label>
                <Input
                  id="rec-date"
                  type="date"
                  value={donationDate}
                  onChange={(e) => setDonationDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rec-verified">Verified By</Label>
              <Input
                id="rec-verified"
                value={verifiedBy}
                onChange={(e) => setVerifiedBy(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rec-notes">Notes</Label>
              <Textarea
                id="rec-notes"
                placeholder="Screening notes, bag ID, or camp reference..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Recording..." : "Save Donation Record"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
