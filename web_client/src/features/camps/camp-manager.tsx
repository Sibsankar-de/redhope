"use client";

import * as React from "react";
import { CalendarHeart, Users } from "lucide-react";
import {
  CampRegistrationStatusBadge,
  CampStatusBadge,
} from "@/components/status-badge";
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
import { ProgressBar } from "@/components/ui/progress";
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
  type CampRegistration,
  type CampRegistrationStatus,
  type CampStatus,
  type CreateCampInput,
  type DonationCamp,
} from "@/domain/types";
import { campRepository } from "@/lib/api/repositories";

const EMPTY_CAMP: CreateCampInput = {
  title: "",
  description: "",
  venue: "",
  address: "",
  city: "",
  state: "",
  startDate: "2026-12-20T09:00",
  endDate: "2026-12-20T16:00",
  targetUnits: 50,
  capacity: 75,
  status: "UPCOMING",
};

export function CampManager() {
  const [camps, setCamps] = React.useState<DonationCamp[]>([]);
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [query, setQuery] = React.useState<string>("");
  const [selectedCampId, setSelectedCampId] = React.useState<string | null>(
    null,
  );
  const [registrations, setRegistrations] = React.useState<CampRegistration[]>(
    [],
  );
  const [form, setForm] = React.useState<CreateCampInput>(EMPTY_CAMP);
  const [savingCamp, setSavingCamp] = React.useState(false);

  const [regName, setRegName] = React.useState("");
  const [regGroup, setRegGroup] = React.useState<BloodGroup>("O_POS");
  const [regPhone, setRegPhone] = React.useState("");
  const [regEmail, setRegEmail] = React.useState("");
  const [savingReg, setSavingReg] = React.useState(false);

  const loadCamps = React.useCallback(async () => {
    const res = await campRepository.listCamps({
      status: statusFilter === "ALL" ? undefined : (statusFilter as CampStatus),
      q: query.trim() || undefined,
    });
    setCamps(res.items);
    setSelectedCampId((prev) =>
      prev && res.items.some((c) => c.id === prev)
        ? prev
        : (res.items[0]?.id ?? null),
    );
  }, [statusFilter, query]);

  const loadRegistrations = React.useCallback(async (campId: string | null) => {
    if (!campId) {
      setRegistrations([]);
      return;
    }
    const items = await campRepository.listRegistrations(campId);
    setRegistrations(items);
  }, []);

  React.useEffect(() => {
    let active = true;
    campRepository
      .listCamps({
        status:
          statusFilter === "ALL" ? undefined : (statusFilter as CampStatus),
        q: query.trim() || undefined,
      })
      .then((res) => {
        if (!active) return;
        setCamps(res.items);
        setSelectedCampId((prev) =>
          prev && res.items.some((c) => c.id === prev)
            ? prev
            : (res.items[0]?.id ?? null),
        );
      });
    return () => {
      active = false;
    };
  }, [statusFilter, query]);

  React.useEffect(() => {
    let active = true;
    if (!selectedCampId) {
      return () => {
        active = false;
      };
    }
    campRepository.listRegistrations(selectedCampId).then((items) => {
      if (active) setRegistrations(items);
    });
    return () => {
      active = false;
    };
  }, [selectedCampId]);

  const selectedCamp = camps.find((c) => c.id === selectedCampId) ?? null;

  async function handleCreateCamp(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.venue.trim() || !form.city.trim()) return;
    setSavingCamp(true);
    try {
      const created = await campRepository.createCamp({
        ...form,
        targetUnits: Math.max(1, Number(form.targetUnits) || 1),
        capacity: Math.max(1, Number(form.capacity) || 1),
      });
      setForm(EMPTY_CAMP);
      await loadCamps();
      setSelectedCampId(created.id);
    } finally {
      setSavingCamp(false);
    }
  }

  async function handleCampStatusChange(campId: string, status: CampStatus) {
    await campRepository.updateCamp(campId, { status });
    await loadCamps();
  }

  async function handleAddRegistration(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCamp || !regName.trim() || !regPhone.trim()) return;
    setSavingReg(true);
    try {
      await campRepository.registerForCamp({
        campId: selectedCamp.id,
        donorName: regName.trim(),
        bloodGroup: regGroup,
        phone: regPhone.trim(),
        email: regEmail.trim() || undefined,
      });
      setRegName("");
      setRegPhone("");
      setRegEmail("");
      await Promise.all([loadCamps(), loadRegistrations(selectedCamp.id)]);
    } finally {
      setSavingReg(false);
    }
  }

  async function handleRegistrationStatus(
    registrationId: string,
    status: CampRegistrationStatus,
  ) {
    if (!selectedCamp) return;
    await campRepository.updateRegistrationStatus(
      registrationId,
      status,
      status === "DONATED" ? 1 : 0,
    );
    await Promise.all([loadCamps(), loadRegistrations(selectedCamp.id)]);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col gap-3 rounded-sm border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs font-mono text-muted-foreground">
              {camps.length} DONATION CAMPS
            </div>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Search camp, venue, city..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-48"
              />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger
                  className="w-36"
                  aria-label="Filter camps by status"
                >
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="UPCOMING">Upcoming</SelectItem>
                  <SelectItem value="ONGOING">Ongoing</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3">
            {camps.map((camp) => {
              const isSelected = camp.id === selectedCampId;
              return (
                <Card
                  key={camp.id}
                  className={isSelected ? "border-primary" : undefined}
                >
                  <CardContent className="p-5 space-y-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-semibold text-sm">
                            {camp.title}
                          </span>
                          <CampStatusBadge status={camp.status} />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {camp.venue} · {camp.address}, {camp.city},{" "}
                          {camp.state}
                        </p>
                        <p className="text-xs font-mono text-muted-foreground">
                          {new Date(camp.startDate).toLocaleString()} —{" "}
                          {new Date(camp.endDate).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Select
                          value={camp.status}
                          onValueChange={(value) =>
                            handleCampStatusChange(camp.id, value as CampStatus)
                          }
                        >
                          <SelectTrigger
                            className="h-8 w-32 text-xs"
                            aria-label={`Change status for ${camp.title}`}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="DRAFT">Draft</SelectItem>
                            <SelectItem value="UPCOMING">Upcoming</SelectItem>
                            <SelectItem value="ONGOING">Ongoing</SelectItem>
                            <SelectItem value="COMPLETED">Completed</SelectItem>
                            <SelectItem value="CANCELLED">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          size="sm"
                          variant={isSelected ? "default" : "outline"}
                          onClick={() => setSelectedCampId(camp.id)}
                        >
                          Registrations ({camp.registeredCount})
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-mono text-muted-foreground">
                          <span>CAPACITY</span>
                          <span>
                            {camp.registeredCount} / {camp.capacity} DONORS
                          </span>
                        </div>
                        <ProgressBar
                          value={camp.registeredCount}
                          max={camp.capacity}
                          tone="primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-mono text-muted-foreground">
                          <span>UNITS COLLECTED</span>
                          <span>
                            {camp.collectedUnits} / {camp.targetUnits} UNITS
                          </span>
                        </div>
                        <ProgressBar
                          value={camp.collectedUnits}
                          max={camp.targetUnits}
                          tone="ok"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {camps.length === 0 ? (
              <Card>
                <CardContent className="p-0">
                  <Empty className="py-10">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <CalendarHeart className="size-4" />
                      </EmptyMedia>
                      <EmptyTitle>No donation camps found</EmptyTitle>
                      <EmptyDescription>
                        No donation camps match the current filter.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>

        <form onSubmit={handleCreateCamp}>
          <Card>
            <CardHeader>
              <CardTitle>Create Donation Camp</CardTitle>
              <CardDescription>
                Schedule a new blood donation drive and open donor
                registrations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="camp-title">Camp Title</Label>
                <Input
                  id="camp-title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="camp-venue">Venue</Label>
                <Input
                  id="camp-venue"
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="camp-address">Address</Label>
                <Input
                  id="camp-address"
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="camp-city">City</Label>
                  <Input
                    id="camp-city"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="camp-state">State</Label>
                  <Input
                    id="camp-state"
                    value={form.state}
                    onChange={(e) =>
                      setForm({ ...form, state: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="camp-start">Starts At</Label>
                  <Input
                    id="camp-start"
                    type="datetime-local"
                    value={form.startDate}
                    onChange={(e) =>
                      setForm({ ...form, startDate: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="camp-end">Ends At</Label>
                  <Input
                    id="camp-end"
                    type="datetime-local"
                    value={form.endDate}
                    onChange={(e) =>
                      setForm({ ...form, endDate: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="camp-target">Target Units</Label>
                  <Input
                    id="camp-target"
                    type="number"
                    min={1}
                    value={form.targetUnits}
                    onChange={(e) =>
                      setForm({ ...form, targetUnits: Number(e.target.value) })
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="camp-cap">Donor Capacity</Label>
                  <Input
                    id="camp-cap"
                    type="number"
                    min={1}
                    value={form.capacity}
                    onChange={(e) =>
                      setForm({ ...form, capacity: Number(e.target.value) })
                    }
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="camp-desc">Description</Label>
                <Textarea
                  id="camp-desc"
                  value={form.description ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={savingCamp}>
                {savingCamp ? "Creating..." : "Publish Camp"}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </div>

      {selectedCamp ? (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>
                Camp Registrations — {selectedCamp.title}
              </CardTitle>
              <CardDescription>
                Check in arriving donors, record completed donations, or register
                walk-ins.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <form
              onSubmit={handleAddRegistration}
              className="grid grid-cols-1 gap-3 rounded-sm border border-border bg-surface p-4 sm:grid-cols-5"
            >
              <Input
                placeholder="Donor full name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                required
              />
              <Select
                value={regGroup}
                onValueChange={(value) => setRegGroup(value as BloodGroup)}
              >
                <SelectTrigger
                  className="w-full font-mono"
                  aria-label="Registration blood group"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BLOOD_GROUPS.map((g) => (
                    <SelectItem key={g} value={g} className="font-mono">
                      {BLOOD_GROUP_LABELS[g]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                placeholder="Phone number"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                required
              />
              <Input
                placeholder="Email (optional)"
                type="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
              />
              <Button type="submit" disabled={savingReg}>
                {savingReg ? "Adding..." : "Register Donor"}
              </Button>
            </form>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Donor</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Units</TableHead>
                  <TableHead>Checked In</TableHead>
                  <TableHead className="text-right">Workflow</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {registrations.map((reg) => (
                  <TableRow key={reg.id}>
                    <TableCell>
                      <div className="font-medium">{reg.donorName}</div>
                      <div className="text-xs font-mono text-muted-foreground">
                        {reg.phone}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono font-bold text-primary">
                      {BLOOD_GROUP_LABELS[reg.bloodGroup]}
                    </TableCell>
                    <TableCell>
                      <CampRegistrationStatusBadge status={reg.status} />
                    </TableCell>
                    <TableCell className="font-mono tabular-nums">
                      {reg.unitsDonated}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {reg.checkedInAt
                        ? new Date(reg.checkedInAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reg.status === "CHECKED_IN"}
                          onClick={() =>
                            handleRegistrationStatus(reg.id, "CHECKED_IN")
                          }
                        >
                          Check In
                        </Button>
                        <Button
                          size="sm"
                          disabled={reg.status === "DONATED"}
                          onClick={() =>
                            handleRegistrationStatus(reg.id, "DONATED")
                          }
                        >
                          Mark Donated
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={reg.status === "NO_SHOW"}
                          onClick={() =>
                            handleRegistrationStatus(reg.id, "NO_SHOW")
                          }
                        >
                          No Show
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {registrations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="p-0">
                      <Empty className="py-10">
                        <EmptyHeader>
                          <EmptyMedia variant="icon">
                            <Users className="size-4" />
                          </EmptyMedia>
                          <EmptyTitle>No registrations yet</EmptyTitle>
                          <EmptyDescription>
                            Add a donor registration above to start tracking check-ins for this camp.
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
      ) : null}
    </div>
  );
}
