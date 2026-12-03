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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BLOOD_GROUP_LABELS,
  BLOOD_GROUPS,
  type BloodGroup,
  type CollaborationDirection,
  type CollaborationStatus,
  type CreateCollaborationInput,
  type EcosystemPartner,
  type InterOrgCollaboration,
  type RequestUrgency,
} from "@/domain/types";

function collaborationVariant(
  status: CollaborationStatus,
): "ok" | "info" | "warn" | "critical" | "default" {
  switch (status) {
    case "COMPLETED":
      return "ok";
    case "IN_TRANSIT":
    case "ACCEPTED":
      return "info";
    case "OPEN":
      return "warn";
    case "DECLINED":
      return "critical";
  }
}

export function InterOrgCollaborationPanel({
  partners,
  collaborations,
  onCreateCollaboration,
  onUpdateStatus,
}: {
  partners: EcosystemPartner[];
  collaborations: InterOrgCollaboration[];
  onCreateCollaboration: (input: CreateCollaborationInput) => Promise<void>;
  onUpdateStatus: (id: string, status: CollaborationStatus) => Promise<void>;
}) {
  const [showForm, setShowForm] = React.useState(false);
  const [partnerId, setPartnerId] = React.useState("");
  const [direction, setDirection] =
    React.useState<CollaborationDirection>("OUTGOING");
  const [bloodGroup, setBloodGroup] = React.useState<BloodGroup>("O_NEG");
  const [units, setUnits] = React.useState("2");
  const [urgency, setUrgency] = React.useState<RequestUrgency>("HIGH");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const selectedPartnerId = partnerId || partners[0]?.id || "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const partner = partners.find((p) => p.id === selectedPartnerId);
    if (!partner) return;
    setSubmitting(true);
    try {
      await onCreateCollaboration({
        partnerId: partner.id,
        partnerName: partner.organizationName,
        direction,
        bloodGroup,
        units: Math.max(1, Number(units) || 1),
        urgency,
        notes,
      });
      setNotes("");
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Inter-Organization Collaboration &amp; Mutual Aid</CardTitle>
          <CardDescription>
            Coordinate emergency unit transfers, surplus sharing, and joint
            fulfilment across partner organizations.
          </CardDescription>
        </div>
        <Button
          size="sm"
          variant={showForm ? "outline" : "default"}
          onClick={() => setShowForm((prev) => !prev)}
          disabled={partners.length === 0}
        >
          {showForm ? "Cancel" : "New Mutual-Aid Request"}
        </Button>
      </CardHeader>

      {showForm ? (
        <CardContent className="border-b border-border bg-surface">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Select
                value={selectedPartnerId}
                onValueChange={setPartnerId}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select partner" />
                </SelectTrigger>
                <SelectContent>
                  {partners.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.organizationName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={direction}
                onValueChange={(value) =>
                  setDirection(value as CollaborationDirection)
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Direction" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="OUTGOING">
                    Outgoing (Request Units)
                  </SelectItem>
                  <SelectItem value="INCOMING">
                    Incoming (Offer Units)
                  </SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={bloodGroup}
                onValueChange={(value) => setBloodGroup(value as BloodGroup)}
              >
                <SelectTrigger className="w-full font-mono">
                  <SelectValue placeholder="Blood group" />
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
                type="number"
                min={1}
                value={units}
                onChange={(e) => setUnits(e.target.value)}
                placeholder="Units"
              />
              <Select
                value={urgency}
                onValueChange={(value) => setUrgency(value as RequestUrgency)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Urgency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CRITICAL">CRITICAL</SelectItem>
                  <SelectItem value="HIGH">HIGH</SelectItem>
                  <SelectItem value="NORMAL">NORMAL</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Input
                className="flex-1"
                placeholder="Coordination notes (cold-chain dispatch, ward contact, pickup window)..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? "Dispatching..." : "Submit Request"}
              </Button>
            </div>
          </form>
        </CardContent>
      ) : null}

      <CardContent className="space-y-3">
        {collaborations.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-border bg-surface p-3.5"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{item.direction}</Badge>
                <span className="text-sm font-semibold">
                  {item.partnerName}
                </span>
                <Badge variant="default">
                  {BLOOD_GROUP_LABELS[item.bloodGroup]} • {item.units} units
                </Badge>
                <Badge
                  variant={item.urgency === "CRITICAL" ? "critical" : "info"}
                >
                  {item.urgency}
                </Badge>
              </div>
              {item.notes ? (
                <p className="text-xs text-muted-foreground">{item.notes}</p>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <Badge variant={collaborationVariant(item.status)}>
                {item.status}
              </Badge>
              {item.status === "OPEN" ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void onUpdateStatus(item.id, "ACCEPTED")}
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void onUpdateStatus(item.id, "DECLINED")}
                  >
                    Decline
                  </Button>
                </>
              ) : null}
              {item.status === "ACCEPTED" ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void onUpdateStatus(item.id, "IN_TRANSIT")}
                >
                  Mark In Transit
                </Button>
              ) : null}
              {item.status === "IN_TRANSIT" ? (
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => void onUpdateStatus(item.id, "COMPLETED")}
                >
                  Mark Completed
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
