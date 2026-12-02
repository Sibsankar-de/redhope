"use client";

import * as React from "react";
import { AuthNotice } from "@/components/auth-notice";
import { DonorAvailabilityBadge } from "@/components/status-badge";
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
import { Input, Label, Select } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDonorEligibility } from "@/domain/blood";
import {
  BLOOD_GROUP_LABELS,
  BLOOD_GROUPS,
  type BloodGroup,
  type CreateDonorInput,
  type Donor,
} from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import { donorRepository } from "@/lib/api/repositories";
import { DonationLedger } from "./donation-ledger";

const EMPTY_DONOR: CreateDonorInput = {
  fullName: "",
  bloodGroup: "O_POS",
  phone: "",
  email: "",
  city: "",
  lastDonationDate: "",
  isAvailable: true,
};

type DonorTab = "directory" | "donations";
type ActivityFilter = "ALL" | "ELIGIBLE" | "COOLDOWN" | "AVAILABLE";

export function DonorManager() {
  const [activeTab, setActiveTab] = React.useState<DonorTab>("directory");
  const [donors, setDonors] = React.useState<Donor[]>([]);
  const [groupFilter, setGroupFilter] = React.useState<string>("ALL");
  const [activityFilter, setActivityFilter] =
    React.useState<ActivityFilter>("ALL");
  const [query, setQuery] = React.useState<string>("");
  const [form, setForm] = React.useState<CreateDonorInput>(EMPTY_DONOR);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<{
    text: string;
    unauthorized: boolean;
  } | null>(null);

  const loadDonors = React.useCallback(async () => {
    const res = await donorRepository.listDonors({
      bloodGroup:
        groupFilter === "ALL" ? undefined : (groupFilter as BloodGroup),
      q: query.trim() || undefined,
    });
    setDonors(res.items);
  }, [groupFilter, query]);

  React.useEffect(() => {
    let active = true;
    donorRepository
      .listDonors({
        bloodGroup:
          groupFilter === "ALL" ? undefined : (groupFilter as BloodGroup),
        q: query.trim() || undefined,
      })
      .then((res) => {
        if (active) {
          setDonors(res.items);
          setError(null);
        }
      })
      .catch((err) => {
        if (!active) return;
        const unauthorized =
          err instanceof ApiError && (err.status === 401 || err.status === 403);
        setError({
          text:
            err instanceof ApiError ? err.message : "Failed to load donors.",
          unauthorized,
        });
      });

    return () => {
      active = false;
    };
  }, [groupFilter, query]);

  async function handleCreateDonor(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await donorRepository.createDonor({
        fullName: form.fullName.trim(),
        bloodGroup: form.bloodGroup,
        phone: form.phone?.trim() || undefined,
        email: form.email?.trim() || undefined,
        city: form.city?.trim() || undefined,
        lastDonationDate: form.lastDonationDate?.trim() || undefined,
        isAvailable: form.isAvailable,
      });
      setForm(EMPTY_DONOR);
      await loadDonors();
    } catch (err) {
      setError({
        text:
          err instanceof ApiError ? err.message : "Failed to register donor.",
        unauthorized: false,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAvailability(donor: Donor) {
    try {
      await donorRepository.updateDonorAvailability(
        donor.id,
        !donor.isAvailable,
      );
      await loadDonors();
    } catch (err) {
      setError({
        text:
          err instanceof ApiError
            ? err.message
            : "Failed to update donor availability.",
        unauthorized: false,
      });
    }
  }

  const filteredDonors = React.useMemo(() => {
    return donors.filter((donor) => {
      if (activityFilter === "AVAILABLE" && !donor.isAvailable) return false;
      const { eligible } = getDonorEligibility(donor.lastDonationDate);
      if (activityFilter === "ELIGIBLE" && (!eligible || !donor.isAvailable)) {
        return false;
      }
      if (activityFilter === "COOLDOWN" && eligible) return false;
      return true;
    });
  }, [donors, activityFilter]);

  if (error?.unauthorized) {
    return <AuthNotice message={error.text} isUnauthorized />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <Button
          size="sm"
          variant={activeTab === "directory" ? "default" : "outline"}
          onClick={() => setActiveTab("directory")}
        >
          Donor Network & Activity
        </Button>
        <Button
          size="sm"
          variant={activeTab === "donations" ? "default" : "outline"}
          onClick={() => setActiveTab("donations")}
        >
          Donation Records
        </Button>
      </div>

      {activeTab === "donations" ? (
        <DonationLedger donors={donors} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Registered Donors</CardTitle>
                <CardDescription>
                  Track donor availability, 90-day eligibility, and activity.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  placeholder="Search name, phone, city..."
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
                      {BLOOD_GROUP_LABELS[g]}
                    </option>
                  ))}
                </Select>
                <Select
                  value={activityFilter}
                  onChange={(e) =>
                    setActivityFilter(e.target.value as ActivityFilter)
                  }
                  className="w-36"
                  aria-label="Filter by activity"
                >
                  <option value="ALL">All Activity</option>
                  <option value="ELIGIBLE">Eligible Now</option>
                  <option value="AVAILABLE">Available Only</option>
                  <option value="COOLDOWN">In Cooldown</option>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {error ? (
                <div className="m-4 rounded-sm border border-status-critical/40 bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
                  {error.text}
                </div>
              ) : null}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Donor</TableHead>
                    <TableHead>Group</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Last Donation</TableHead>
                    <TableHead>Eligibility</TableHead>
                    <TableHead>Availability</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDonors.map((donor) => {
                    const eligibility = getDonorEligibility(
                      donor.lastDonationDate,
                    );
                    return (
                      <TableRow key={donor.id}>
                        <TableCell>
                          <div className="font-medium">{donor.fullName}</div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {donor.phone ?? donor.email ?? "—"}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono font-bold">
                          {BLOOD_GROUP_LABELS[donor.bloodGroup]}
                        </TableCell>
                        <TableCell>{donor.city ?? "—"}</TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {donor.lastDonationDate
                            ? new Date(
                                donor.lastDonationDate,
                              ).toLocaleDateString()
                            : "Never"}
                        </TableCell>
                        <TableCell>
                          {eligibility.eligible ? (
                            <Badge variant="ok">ELIGIBLE</Badge>
                          ) : (
                            <Badge variant="warn">
                              COOLDOWN ({eligibility.daysRemaining}d)
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <DonorAvailabilityBadge
                            isAvailable={donor.isAvailable}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleAvailability(donor)}
                          >
                            {donor.isAvailable
                              ? "Mark Unavailable"
                              : "Mark Available"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {filteredDonors.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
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
              Add a walk-in or organization-managed blood donor.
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
                    {BLOOD_GROUP_LABELS[g]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dnr-phone">Phone</Label>
              <Input
                id="dnr-phone"
                value={form.phone ?? ""}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dnr-email">Email</Label>
              <Input
                id="dnr-email"
                type="email"
                value={form.email ?? ""}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dnr-city">City</Label>
              <Input
                id="dnr-city"
                value={form.city ?? ""}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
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
                    lastDonationDate: e.target.value,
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
      )}
    </div>
  );
}
