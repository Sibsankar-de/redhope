"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  type CreatePartnerInput,
  type EcosystemPartner,
  type OrganizationType,
  type PartnerTier,
  type PartnershipStatus,
} from "@/domain/types";

function partnerStatusVariant(
  status: PartnershipStatus,
): "ok" | "warn" | "default" {
  switch (status) {
    case "ACTIVE":
      return "ok";
    case "MOU_PENDING":
      return "warn";
    case "PAUSED":
      return "default";
  }
}

export function PartnerNetworkPanel({
  partners,
  onCreatePartner,
  onUpdateStatus,
}: {
  partners: EcosystemPartner[];
  onCreatePartner: (input: CreatePartnerInput) => Promise<void>;
  onUpdateStatus: (id: string, status: PartnershipStatus) => Promise<void>;
}) {
  const [showForm, setShowForm] = React.useState(false);
  const [organizationName, setOrganizationName] = React.useState("");
  const [type, setType] = React.useState<OrganizationType>("BLOOD_BANK");
  const [city, setCity] = React.useState("");
  const [state, setState] = React.useState("");
  const [tier, setTier] = React.useState<PartnerTier>("REGIONAL");
  const [isRuralOutreach, setIsRuralOutreach] = React.useState(false);
  const [contactEmail, setContactEmail] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");
  const [selectedGroups, setSelectedGroups] = React.useState<BloodGroup[]>([
    "O_POS",
    "O_NEG",
  ]);
  const [submitting, setSubmitting] = React.useState(false);

  function toggleGroup(group: BloodGroup) {
    setSelectedGroups((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!organizationName.trim() || !city.trim() || !state.trim()) return;
    setSubmitting(true);
    try {
      await onCreatePartner({
        organizationName,
        type,
        city,
        state,
        isRuralOutreach,
        tier,
        sharedBloodGroups:
          selectedGroups.length > 0 ? selectedGroups : ["O_POS"],
        contactEmail: contactEmail.trim() || "partner@redhope.org",
        contactPhone: contactPhone.trim() || "+91-0000-000000",
      });
      setOrganizationName("");
      setCity("");
      setState("");
      setContactEmail("");
      setContactPhone("");
      setIsRuralOutreach(false);
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Partner Network &amp; Community Organizations</CardTitle>
          <CardDescription>
            Participating blood banks, hospitals, NGOs, and rural outreach
            partners connected to your coordination network.
          </CardDescription>
        </div>
        <Button
          size="sm"
          variant={showForm ? "outline" : "default"}
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? "Cancel" : "Add Partner"}
        </Button>
      </CardHeader>

      {showForm ? (
        <CardContent className="border-b border-border bg-surface">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                placeholder="Organization name"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                required
              />
              <select
                value={type}
                onChange={(e) => setType(e.target.value as OrganizationType)}
                className="h-9 rounded-sm border border-border bg-surface-elevated px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="BLOOD_BANK">Blood Bank</option>
                <option value="HOSPITAL">Hospital</option>
                <option value="NGO">NGO</option>
                <option value="CLINIC">Clinic</option>
                <option value="OTHER">Community Org</option>
              </select>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as PartnerTier)}
                className="h-9 rounded-sm border border-border bg-surface-elevated px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="STRATEGIC">Strategic Partner</option>
                <option value="REGIONAL">Regional Partner</option>
                <option value="COMMUNITY">Community Partner</option>
              </select>
              <Input
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
              <Input
                placeholder="State"
                value={state}
                onChange={(e) => setState(e.target.value)}
                required
              />
              <Input
                placeholder="Contact email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
              <Input
                placeholder="Contact phone"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
              />
              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={isRuralOutreach}
                  onChange={(e) => setIsRuralOutreach(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                Rural / Underserved Outreach Partner
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-muted-foreground">
                Shared Blood Groups
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BLOOD_GROUPS.map((group) => {
                  const active = selectedGroups.includes(group);
                  return (
                    <button
                      key={group}
                      type="button"
                      onClick={() => toggleGroup(group)}
                      className={`rounded-sm border px-2 py-1 font-mono text-xs cursor-pointer ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface-elevated text-muted-foreground"
                      }`}
                    >
                      {BLOOD_GROUP_LABELS[group]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? "Saving..." : "Register Partner"}
              </Button>
            </div>
          </form>
        </CardContent>
      ) : null}

      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Organization</TableHead>
              <TableHead>Type &amp; Tier</TableHead>
              <TableHead>Region</TableHead>
              <TableHead>Shared Groups</TableHead>
              <TableHead>Reliability</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {partners.map((partner) => (
              <TableRow key={partner.id}>
                <TableCell>
                  <div className="font-medium">{partner.organizationName}</div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {partner.contactPhone}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-xs font-medium">{partner.type}</div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {partner.tier}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-xs">
                    {partner.city}, {partner.state}
                  </div>
                  {partner.isRuralOutreach ? (
                    <Badge variant="info" className="mt-1">
                      RURAL OUTREACH
                    </Badge>
                  ) : null}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {partner.sharedBloodGroups.map((group) => (
                      <Badge key={group} variant="outline">
                        {BLOOD_GROUP_LABELS[group]}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="font-mono tabular-nums">
                  {partner.reliabilityScore}%
                </TableCell>
                <TableCell>
                  <Badge variant={partnerStatusVariant(partner.status)}>
                    {partner.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {partner.status !== "ACTIVE" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void onUpdateStatus(partner.id, "ACTIVE")}
                    >
                      Activate
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void onUpdateStatus(partner.id, "PAUSED")}
                    >
                      Pause
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
