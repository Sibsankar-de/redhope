"use client";

import * as React from "react";
import { DonorStatusBadge } from "@/components/status-badge";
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
  type CreateDonorInput,
  type Donor,
  type DonorStatus,
} from "@/domain/types";
import { donorRepository } from "@/lib/data/local-repositories";

const EMPTY_DONOR: CreateDonorInput = {
  fullName: "",
  bloodGroup: "O+",
  phone: "",
  email: "",
  city: "",
  lastDonationDate: null,
  eligibleToDonate: true,
};

export function DonorManager() {
  const [donors, setDonors] = React.useState<Donor[]>([]);
  const [groupFilter, setGroupFilter] = React.useState<string>("ALL");
  const [query, setQuery] = React.useState<string>("");
  const [form, setForm] = React.useState<CreateDonorInput>(EMPTY_DONOR);
  const [saving, setSaving] = React.useState(false);

  const loadDonors = React.useCallback(async () => {
    setDonors(await donorRepository.listDonors());
  }, []);

  React.useEffect(() => {
    let active = true;
    donorRepository.listDonors().then((data) => {
      if (active) setDonors(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const filtered = donors.filter((donor) => {
    const matchesGroup =
      groupFilter === "ALL" || donor.bloodGroup === groupFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      donor.fullName.toLowerCase().includes(q) ||
      donor.city.toLowerCase().includes(q) ||
      donor.phone.toLowerCase().includes(q);
    return matchesGroup && matchesQuery;
  });

  async function handleCreateDonor(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) return;
    setSaving(true);
    await donorRepository.createDonor(form);
    setForm(EMPTY_DONOR);
    await loadDonors();
    setSaving(false);
  }

  async function handleStatusChange(id: string, status: DonorStatus) {
    await donorRepository.updateDonorStatus(id, status);
    await loadDonors();
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Registered Donors</CardTitle>
            <CardDescription>
              Directory of organization-managed blood donors.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search name or city..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-44"
            />
            <Select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="w-28"
              aria-label="Filter by blood group"
            >
              <option value="ALL">All Groups</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Donor</TableHead>
                <TableHead>Group</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Last Donation</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Set Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((donor) => (
                <TableRow key={donor.id}>
                  <TableCell>
                    <div className="font-medium">{donor.fullName}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {donor.phone}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono font-bold">
                    {donor.bloodGroup}
                  </TableCell>
                  <TableCell>{donor.city}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {donor.lastDonationDate ?? "Never"}
                  </TableCell>
                  <TableCell>
                    <DonorStatusBadge status={donor.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Select
                      value={donor.status}
                      onChange={(e) =>
                        handleStatusChange(
                          donor.id,
                          e.target.value as DonorStatus,
                        )
                      }
                      className="w-32 ml-auto"
                      aria-label={`Status for ${donor.fullName}`}
                    >
                      <option value="active">Eligible</option>
                      <option value="deferred">Deferred</option>
                      <option value="inactive">Inactive</option>
                    </Select>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground py-8"
                  >
                    No donors match the current filter.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <form onSubmit={handleCreateDonor}>
        <Card>
          <CardHeader>
            <CardTitle>Register Donor</CardTitle>
            <CardDescription>
              Add a walk-in or verified community donor.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="dnr-name">Full Name</Label>
              <Input
                id="dnr-name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dnr-group">Blood Group</Label>
              <Select
                id="dnr-group"
                value={form.bloodGroup}
                onChange={(e) =>
                  setForm({ ...form, bloodGroup: e.target.value as BloodGroup })
                }
              >
                {BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dnr-phone">Phone</Label>
              <Input
                id="dnr-phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dnr-email">Email</Label>
              <Input
                id="dnr-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dnr-city">City</Label>
              <Input
                id="dnr-city"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dnr-date">Last Donation Date</Label>
              <Input
                id="dnr-date"
                type="date"
                value={form.lastDonationDate ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    lastDonationDate: e.target.value || null,
                  })
                }
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Adding..." : "Register Donor"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
