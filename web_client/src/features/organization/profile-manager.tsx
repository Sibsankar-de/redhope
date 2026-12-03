"use client";

import * as React from "react";
import { toast } from "sonner";
import { AuthNotice } from "@/components/auth-notice";
import { VerificationBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { Textarea } from "@/components/ui/textarea";
import type { OrganizationProfile, OrganizationType } from "@/domain/types";
import {
  getQueryErrorMessage,
  isUnauthorizedError,
} from "@/store/api/base-query";
import {
  useGetMyOrganizationQuery,
  useSubmitVerificationMutation,
  useUpdateMyOrganizationMutation,
} from "@/store/features/dashboard/dashboard-api";

export function ProfileManager() {
  const {
    data: loadedOrg,
    error: loadError,
    isLoading,
  } = useGetMyOrganizationQuery();
  const [updateMyOrganization, { isLoading: updatingOrg }] =
    useUpdateMyOrganizationMutation();
  const [submitVerification, { isLoading: submittingVerif }] =
    useSubmitVerificationMutation();
  const saving = updatingOrg || submittingVerif;

  const [orgDraft, setOrg] = React.useState<OrganizationProfile | null>(null);
  const [notesDraft, setVerificationNotes] = React.useState<string | null>(
    null,
  );

  const org = orgDraft ?? loadedOrg ?? null;
  const verificationNotes = notesDraft ?? loadedOrg?.verificationNotes ?? "";

  if (loadError && !org) {
    return (
      <AuthNotice
        message={getQueryErrorMessage(
          loadError,
          "Failed to load organization profile.",
        )}
        isUnauthorized={isUnauthorizedError(loadError)}
      />
    );
  }

  if (isLoading || !org) {
    return (
      <div className="text-sm text-muted-foreground">
        Loading organization profile...
      </div>
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!org) return;
    try {
      const updated = await updateMyOrganization({
        name: org.name,
        type: org.type,
        licenseNumber: org.licenseNumber,
        email: org.email,
        phone: org.phone,
        address: org.address,
        city: org.city,
        state: org.state,
        postalCode: org.postalCode,
        operatingHours: org.operatingHours,
      }).unwrap();
      setOrg(updated);
      toast.success("Organization profile saved.");
    } catch (err) {
      toast.error(getQueryErrorMessage(err, "Failed to save profile."));
    }
  }

  async function handleSubmitVerification(e: React.FormEvent) {
    e.preventDefault();
    try {
      const updated = await submitVerification({
        verificationNotes,
      }).unwrap();
      setOrg(updated);
      toast.success("Verification packet submitted for administrative review.");
    } catch (err) {
      toast.error(getQueryErrorMessage(err, "Failed to submit verification."));
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form onSubmit={handleSaveProfile} className="lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Organization Profile</CardTitle>
            <CardDescription>
              Public contact details, license credentials, and operating hours.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="prof-name">Organization Name</Label>
              <Input
                id="prof-name"
                value={org.name}
                onChange={(e) => setOrg({ ...org, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-type">Type</Label>
              <Select
                value={org.type}
                onValueChange={(value) =>
                  setOrg({ ...org, type: value as OrganizationType })
                }
              >
                <SelectTrigger id="prof-type" className="w-full">
                  <SelectValue placeholder="Organization type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BLOOD_BANK">Blood Bank</SelectItem>
                  <SelectItem value="HOSPITAL">Hospital</SelectItem>
                  <SelectItem value="NGO">NGO</SelectItem>
                  <SelectItem value="CLINIC">Clinic</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-license">License Number</Label>
              <Input
                id="prof-license"
                value={org.licenseNumber ?? ""}
                onChange={(e) =>
                  setOrg({ ...org, licenseNumber: e.target.value || null })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-email">Email</Label>
              <Input
                id="prof-email"
                type="email"
                value={org.email}
                onChange={(e) => setOrg({ ...org, email: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-phone">Phone</Label>
              <Input
                id="prof-phone"
                value={org.phone}
                onChange={(e) => setOrg({ ...org, phone: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="prof-address">Address</Label>
              <Input
                id="prof-address"
                value={org.address}
                onChange={(e) => setOrg({ ...org, address: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-city">City</Label>
              <Input
                id="prof-city"
                value={org.city}
                onChange={(e) => setOrg({ ...org, city: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-state">State</Label>
              <Input
                id="prof-state"
                value={org.state}
                onChange={(e) => setOrg({ ...org, state: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-postal">Postal Code</Label>
              <Input
                id="prof-postal"
                value={org.postalCode ?? ""}
                onChange={(e) =>
                  setOrg({ ...org, postalCode: e.target.value || null })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-hours">Operating Hours</Label>
              <Input
                id="prof-hours"
                value={org.operatingHours ?? ""}
                onChange={(e) =>
                  setOrg({ ...org, operatingHours: e.target.value || null })
                }
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={saving}>
              Save Profile
            </Button>
          </CardFooter>
        </Card>
      </form>

      <form onSubmit={handleSubmitVerification}>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Verification Status</CardTitle>
              <VerificationBadge status={org.verificationStatus} />
            </div>
            <CardDescription>
              Accreditation status required for public blood availability
              listing.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-sm border border-border bg-surface p-3 text-xs space-y-1">
              <div className="font-mono text-muted-foreground">ORG ID</div>
              <div className="font-mono font-medium">{org.id}</div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="verif-notes">Verification Notes / Reference</Label>
              <Textarea
                id="verif-notes"
                value={verificationNotes}
                onChange={(e) => setVerificationNotes(e.target.value)}
                placeholder="Provide license authority reference or inspection details..."
                minLength={3}
                required
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" variant="outline" disabled={saving}>
              Submit for Review
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
