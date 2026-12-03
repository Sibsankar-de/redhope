"use client";

import * as React from "react";
import { DonorCoordinationBadge } from "@/components/status-badge";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { canDonorDonateTo, getDonorEligibility } from "@/domain/blood";
import {
  BLOOD_GROUP_LABELS,
  type BloodRequest,
  type Donor,
  type DonorCoordination,
  type DonorCoordinationStatus,
  type RequestCoordinationNote,
} from "@/domain/types";
import {
  donorRepository,
  requestCoordinationRepository,
} from "@/lib/api/repositories";

export function RequestCoordinationPanel({
  request,
}: {
  request: BloodRequest;
}) {
  const [donors, setDonors] = React.useState<Donor[]>([]);
  const [coordinations, setCoordinations] = React.useState<DonorCoordination[]>(
    [],
  );
  const [notes, setNotes] = React.useState<RequestCoordinationNote[]>([]);
  const [noteAuthor, setNoteAuthor] = React.useState("Coordinator Desk");
  const [noteMessage, setNoteMessage] = React.useState("");
  const [busyDonorId, setBusyDonorId] = React.useState<string | null>(null);
  const [postingNote, setPostingNote] = React.useState(false);

  const loadCoordinationData = React.useCallback(async () => {
    const [donorRes, coordRes, notesRes] = await Promise.all([
      donorRepository.listDonors(),
      requestCoordinationRepository.listDonorCoordinations(request.id),
      requestCoordinationRepository.listCoordinationNotes(request.id),
    ]);
    setDonors(donorRes.items);
    setCoordinations(coordRes);
    setNotes(notesRes);
  }, [request.id]);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      donorRepository.listDonors(),
      requestCoordinationRepository.listDonorCoordinations(request.id),
      requestCoordinationRepository.listCoordinationNotes(request.id),
    ])
      .then(([donorRes, coordRes, notesRes]) => {
        if (!active) return;
        setDonors(donorRes.items);
        setCoordinations(coordRes);
        setNotes(notesRes);
      })
      .catch(() => {
        // Handled by parent request loader if unauthorized
      });

    return () => {
      active = false;
    };
  }, [request.id]);

  const coordinatedIds = new Set(coordinations.map((c) => c.donorId));
  const suitableDonors = donors.filter((donor) => {
    if (!donor.isAvailable || coordinatedIds.has(donor.id)) return false;
    const { eligible } = getDonorEligibility(donor.lastDonationDate);
    return eligible && canDonorDonateTo(donor.bloodGroup, request.bloodGroup);
  });

  async function handleInviteDonor(donor: Donor) {
    setBusyDonorId(donor.id);
    try {
      await requestCoordinationRepository.assignDonorToRequest({
        requestId: request.id,
        donor,
      });
      await loadCoordinationData();
    } finally {
      setBusyDonorId(null);
    }
  }

  async function handleStatusChange(
    id: string,
    status: DonorCoordinationStatus,
  ) {
    await requestCoordinationRepository.updateDonorCoordinationStatus(
      id,
      status,
    );
    await loadCoordinationData();
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteMessage.trim()) return;
    setPostingNote(true);
    try {
      await requestCoordinationRepository.addCoordinationNote(
        request.id,
        noteAuthor,
        noteMessage,
      );
      setNoteMessage("");
      await loadCoordinationData();
    } finally {
      setPostingNote(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Donor Coordination</CardTitle>
          <CardDescription>
            Match compatible, eligible donors for{" "}
            {BLOOD_GROUP_LABELS[request.bloodGroup]} in {request.city}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Assigned Donors ({coordinations.length})
            </div>
            {coordinations.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No donors dispatched yet for this request.
              </p>
            ) : (
              <div className="space-y-2">
                {coordinations.map((coord) => (
                  <div
                    key={coord.id}
                    className="flex flex-col gap-2 rounded-sm border border-border bg-surface p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-medium">{coord.donorName}</span>{" "}
                        <span className="font-mono text-primary font-semibold">
                          {BLOOD_GROUP_LABELS[coord.donorBloodGroup]}
                        </span>
                      </div>
                      <DonorCoordinationBadge status={coord.status} />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-muted-foreground">
                        {coord.donorPhone ?? coord.donorCity ?? "—"}
                      </span>
                      <Select
                        value={coord.status}
                        onValueChange={(value) =>
                          handleStatusChange(
                            coord.id,
                            value as DonorCoordinationStatus,
                          )
                        }
                      >
                        <SelectTrigger
                          className="h-7 w-32 text-xs"
                          aria-label={`Update coordination status for ${coord.donorName}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="INVITED">Invited</SelectItem>
                          <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                          <SelectItem value="COMPLETED">Completed</SelectItem>
                          <SelectItem value="DECLINED">Declined</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Suitable Eligible Donors ({suitableDonors.length})
            </div>
            {suitableDonors.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No additional compatible eligible donors available right now.
              </p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {suitableDonors.slice(0, 8).map((donor) => (
                  <div
                    key={donor.id}
                    className="flex items-center justify-between gap-2 rounded-sm border border-border p-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate">
                          {donor.fullName}
                        </span>
                        <Badge variant="outline">
                          {BLOOD_GROUP_LABELS[donor.bloodGroup]}
                        </Badge>
                      </div>
                      <div className="font-mono text-muted-foreground truncate">
                        {donor.city ?? "Unknown city"} ·{" "}
                        {donor.phone ?? "No phone"}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyDonorId === donor.id}
                      onClick={() => handleInviteDonor(donor)}
                    >
                      {busyDonorId === donor.id ? "..." : "Dispatch"}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Coordination Log</CardTitle>
          <CardDescription>
            Shared updates between responders and requester coordinators.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={handleAddNote} className="space-y-2">
            <div className="space-y-1">
              <Label htmlFor="coord-author">Sender</Label>
              <Input
                id="coord-author"
                value={noteAuthor}
                onChange={(e) => setNoteAuthor(e.target.value)}
                required
              />
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Add status update or dispatch note..."
                value={noteMessage}
                onChange={(e) => setNoteMessage(e.target.value)}
                aria-label="Coordination message"
              />
              <Button type="submit" size="sm" disabled={postingNote}>
                Post
              </Button>
            </div>
          </form>

          {notes.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No coordination notes logged yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-sm border border-border bg-surface p-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {note.authorName}
                    </span>
                    <span>
                      {new Date(note.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="text-foreground">{note.message}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
