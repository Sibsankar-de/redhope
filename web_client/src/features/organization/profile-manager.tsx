"use client";

import * as React from "react";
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
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import type { OrganizationProfile, OrganizationType } from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import { organizationRepository } from "@/lib/api/repositories";

export function ProfileManager() {
  const [org, setOrg] = React.useState<OrganizationProfile | null>(null);
  const [verificationNotes, setVerificationNotes] = React.useState("");
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<{
    text: string;
    unauthorized: boolean;
  } | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    organizationRepository
      .getMyOrganization()
      .then((loaded) => {
        if (!active) return;
        setOrg(loaded);
        setVerificationNotes(loaded.verificationNotes ?? "");
      })
      .catch((err) => {
        if (!active) return;
        const unauthorized =
          err instanceof ApiError && (err.status === 401 || err.status === 403);
        setError({
          text:
            err instanceof ApiError
              ? err.message
              : "Failed to load organization profile.",
          unauthorized,
        });
      });
    return () => {
      active = false;
    };
  }, []);

  if (error && !org) {
    return (
      <AuthNotice
        message={error.text}
        isUnauthorized={error.unauthorized}
      />
    );
  }

  if (!org) {
    return (
      <div className="text-sm text-muted-foreground">
        Loading organization profile...
      </div>
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!org) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const updated = await organizationRepository.updateMyOrganization({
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
      });
      setOrg(updated);
      setMessage("Organization profile saved.");
    } catch (err) {
      setError({
        text:
          err instanceof ApiError ? err.message : "Failed to save profile.",
        unauthorized: false,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitVerification(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const updated =
        await organizationRepository.submitVerification(verificationNotes);
      setOrg(updated);
      setMessage("Verification packet submitted for administrative review.");
    } catch (err) {
      setError({
        text:
          err instanceof ApiError
            ? err.message
            : "Failed to submit verification.",
        unauthorized: false,
      });
    } finally {
      setSaving(false);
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
            {message ? (
              <div className="sm:col-span-2 rounded-sm border border-status-ok/30 bg-status-ok-bg px-3 py-2 text-xs text-status-ok">
                {message}
              </div>
            ) : null}
            {error ? (
              <div className="sm:col-span-2 rounded-sm border border-status-critical/40 bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
                {error.text}
              </div>
            ) : null}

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
                id="prof-type"
                value={org.type}
                onChange={(e) =>
                  setOrg({ ...org, type: e.target.value as OrganizationType })
                }
              >
                <option value="BLOOD_BANK">Blood Bank</option>
                <option value="HOSPITAL">Hospital</option>
                <option value="NGO">NGO</option>
                <option value="CLINIC">Clinic</option>
                <option value="OTHER">Other</option>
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
