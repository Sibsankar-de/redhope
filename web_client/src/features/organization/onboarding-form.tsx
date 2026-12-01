"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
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
import type {
  OrganizationRegistrationInput,
  OrganizationType,
} from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import { authRepository } from "@/lib/api/repositories";
import { setAccessToken } from "@/lib/auth/token";

const EMPTY_FORM: OrganizationRegistrationInput = {
  name: "",
  email: "",
  password: "",
  phone: "",
  organizationName: "",
  type: "BLOOD_BANK",
  licenseNumber: "",
  orgEmail: "",
  orgPhone: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
  operatingHours: "24/7 Emergency & Scheduled",
};

export function OnboardingForm() {
  const router = useRouter();
  const [form, setForm] =
    React.useState<OrganizationRegistrationInput>(EMPTY_FORM);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function updateField<K extends keyof OrganizationRegistrationInput>(
    key: K,
    value: OrganizationRegistrationInput[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await authRepository.registerOrganization({
        ...form,
        phone: form.phone?.trim() || undefined,
        postalCode: form.postalCode?.trim() || undefined,
        licenseNumber: form.licenseNumber?.trim() || undefined,
        operatingHours: form.operatingHours?.trim() || undefined,
      });
      setAccessToken(result.accessToken);
      router.push("/profile");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to register organization. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Organization Registration & Onboarding</CardTitle>
          <CardDescription>
            Create an operator account and register your blood bank, hospital
            unit, NGO, or clinic.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {error ? (
            <div className="sm:col-span-2 rounded-sm border border-status-critical/40 bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="op-name">Operator Full Name</Label>
            <Input
              id="op-name"
              placeholder="Dr. Meera Kulkarni"
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-email">Operator Login Email</Label>
            <Input
              id="op-email"
              type="email"
              placeholder="operator@organization.org"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-password">Password (min 8 chars)</Label>
            <Input
              id="op-password"
              type="password"
              minLength={8}
              value={form.password}
              onChange={(e) => updateField("password", e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-phone">Operator Phone (optional)</Label>
            <Input
              id="op-phone"
              placeholder="+91 98200 11223"
              value={form.phone ?? ""}
              onChange={(e) => updateField("phone", e.target.value)}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2 pt-2 border-t border-border">
            <Label htmlFor="org-name">Organization Name</Label>
            <Input
              id="org-name"
              placeholder="e.g., RedHope Regional Blood Bank"
              value={form.organizationName}
              onChange={(e) => updateField("organizationName", e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="org-type">Organization Type</Label>
            <Select
              id="org-type"
              value={form.type}
              onChange={(e) =>
                updateField("type", e.target.value as OrganizationType)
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
            <Label htmlFor="org-license">License / Registration ID</Label>
            <Input
              id="org-license"
              placeholder="e.g., BB-MH-2026-0114"
              value={form.licenseNumber ?? ""}
              onChange={(e) => updateField("licenseNumber", e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="org-email">Organization Public Email</Label>
            <Input
              id="org-email"
              type="email"
              placeholder="ops@organization.org"
              value={form.orgEmail}
              onChange={(e) => updateField("orgEmail", e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="org-phone">Organization Phone</Label>
            <Input
              id="org-phone"
              placeholder="+91 22 4000 1234"
              value={form.orgPhone}
              onChange={(e) => updateField("orgPhone", e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="org-address">Street Address</Label>
            <Input
              id="org-address"
              placeholder="Building, street, medical district"
              value={form.address}
              onChange={(e) => updateField("address", e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="org-city">City</Label>
            <Input
              id="org-city"
              value={form.city}
              onChange={(e) => updateField("city", e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="org-state">State</Label>
            <Input
              id="org-state"
              value={form.state}
              onChange={(e) => updateField("state", e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="org-postal">Postal Code</Label>
            <Input
              id="org-postal"
              value={form.postalCode ?? ""}
              onChange={(e) => updateField("postalCode", e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="org-hours">Operating Hours</Label>
            <Input
              id="org-hours"
              value={form.operatingHours ?? ""}
              onChange={(e) => updateField("operatingHours", e.target.value)}
            />
          </div>
        </CardContent>

        <CardFooter>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Submitting..." : "Complete Registration"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
