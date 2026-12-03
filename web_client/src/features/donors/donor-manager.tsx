"use client";

import * as React from "react";
import { Users } from "lucide-react";
import { toast } from "sonner";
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
import { getDonorEligibility } from "@/domain/blood";
import {
  BLOOD_GROUP_LABELS,
  BLOOD_GROUPS,
  type BloodGroup,
  type CreateDonorInput,
  type Donor,
} from "@/domain/types";
import {
  getQueryErrorMessage,
  isUnauthorizedError,
} from "@/store/api/base-query";
import {
  setDonorActivityFilter,
  setDonorGroupFilter,
  setDonorQuery,
  useCreateDonorMutation,
  useListDonorsQuery,
  useUpdateDonorAvailabilityMutation,
  type DonorActivityFilter,
} from "@/store/features/donors/donors-slice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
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

export function DonorManager() {
  const dispatch = useAppDispatch();
  const { query, groupFilter, activityFilter } = useAppSelector(
    (state) => state.donors,
  );
  const [activeTab, setActiveTab] = React.useState<DonorTab>("directory");
  const [form, setForm] = React.useState<CreateDonorInput>(EMPTY_DONOR);

  const { data: donorsData, error: loadError } = useListDonorsQuery({
    bloodGroup: groupFilter === "ALL" ? undefined : groupFilter,
    q: query.trim() || undefined,
  });
  const [createDonor, { isLoading: saving }] = useCreateDonorMutation();
  const [updateAvailability] = useUpdateDonorAvailabilityMutation();

  const donors = React.useMemo(() => donorsData?.items ?? [], [donorsData]);

  async function handleCreateDonor(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim()) return;
    try {
      await createDonor({
        fullName: form.fullName.trim(),
        bloodGroup: form.bloodGroup,
        phone: form.phone?.trim() || undefined,
        email: form.email?.trim() || undefined,
        city: form.city?.trim() || undefined,
        lastDonationDate: form.lastDonationDate?.trim() || undefined,
        isAvailable: form.isAvailable,
      }).unwrap();
      setForm(EMPTY_DONOR);
      toast.success("Donor registered.");
    } catch (err) {
      toast.error(getQueryErrorMessage(err, "Failed to register donor."));
    }
  }

  async function handleToggleAvailability(donor: Donor) {
    try {
      await updateAvailability({
        id: donor.id,
        isAvailable: !donor.isAvailable,
      }).unwrap();
    } catch (err) {
      toast.error(
        getQueryErrorMessage(err, "Failed to update donor availability."),
      );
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

  if (isUnauthorizedError(loadError)) {
    return (
      <AuthNotice
        message={getQueryErrorMessage(loadError, "Failed to load donors.")}
        isUnauthorized
      />
    );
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
                  onChange={(e) => dispatch(setDonorQuery(e.target.value))}
                  className="w-44"
                />
                <Select
                  value={groupFilter}
                  onValueChange={(value) => dispatch(setDonorGroupFilter(value))}
                >
                  <SelectTrigger
                    className="w-32"
                    aria-label="Filter by blood group"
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
                <Select
                  value={activityFilter}
                  onValueChange={(value) =>
                    dispatch(
                      setDonorActivityFilter(value as DonorActivityFilter),
                    )
                  }
                >
                  <SelectTrigger
                    className="w-40"
                    aria-label="Filter by activity"
                  >
                    <SelectValue placeholder="All Activity" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Activity</SelectItem>
                    <SelectItem value="ELIGIBLE">Eligible Now</SelectItem>
                    <SelectItem value="AVAILABLE">Available Only</SelectItem>
                    <SelectItem value="COOLDOWN">In Cooldown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loadError ? (
                <div className="m-4 rounded-sm border border-status-critical/40 bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
                  {getQueryErrorMessage(loadError, "Failed to load donors.")}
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
                      <TableCell colSpan={7} className="p-0">
                        <Empty className="py-10">
                          <EmptyHeader>
                            <EmptyMedia variant="icon">
                              <Users className="size-4" />
                            </EmptyMedia>
                            <EmptyTitle>No donors found</EmptyTitle>
                            <EmptyDescription>
                              No donors match the current filter. Adjust filters or register a new donor.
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
                value={form.bloodGroup}
                onValueChange={(value) =>
                  setForm({ ...form, bloodGroup: value as BloodGroup })
                }
              >
                <SelectTrigger id="dnr-group" className="w-full font-mono">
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
