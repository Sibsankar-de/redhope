"use client";

import * as React from "react";
import { AuthNotice } from "@/components/auth-notice";
import { VerificationBadge } from "@/components/status-badge";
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
import type {
  AuthUser,
  OrganizationProfile,
  VerificationStatus,
} from "@/domain/types";
import { ApiError } from "@/lib/api/client";
import { adminRepository } from "@/lib/api/repositories";

export function AdminConsole() {
  const [organizations, setOrganizations] = React.useState<
    OrganizationProfile[]
  >([]);
  const [users, setUsers] = React.useState<AuthUser[]>([]);
  const [reviewNotes, setReviewNotes] = React.useState<Record<string, string>>(
    {},
  );
  const [error, setError] = React.useState<{
    text: string;
    unauthorized: boolean;
  } | null>(null);

  const loadAdminData = React.useCallback(async () => {
    const [orgsRes, usersRes] = await Promise.all([
      adminRepository.listOrganizations(),
      adminRepository.listUsers(),
    ]);
    setOrganizations(orgsRes.items);
    setUsers(usersRes.items);
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      adminRepository.listOrganizations(),
      adminRepository.listUsers(),
    ])
      .then(([orgsRes, usersRes]) => {
        if (!active) return;
        setOrganizations(orgsRes.items);
        setUsers(usersRes.items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        const unauthorized =
          err instanceof ApiError && (err.status === 401 || err.status === 403);
        setError({
          text:
            err instanceof ApiError
              ? err.message
              : "Failed to load admin console.",
          unauthorized,
        });
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleReview(
    orgId: string,
    status: Exclude<VerificationStatus, "PENDING">,
  ) {
    setError(null);
    try {
      const note = reviewNotes[orgId] ?? "";
      await adminRepository.verifyOrganization(orgId, status, note);
      await loadAdminData();
    } catch (err) {
      setError({
        text:
          err instanceof ApiError
            ? err.message
            : "Failed to update verification.",
        unauthorized: false,
      });
    }
  }

  async function handleToggleUser(user: AuthUser) {
    setError(null);
    try {
      await adminRepository.updateUserStatus(user.id, !user.isActive);
      await loadAdminData();
    } catch (err) {
      setError({
        text:
          err instanceof ApiError ? err.message : "Failed to update user.",
        unauthorized: false,
      });
    }
  }

  if (error?.unauthorized) {
    return (
      <AuthNotice
        title="Platform Admin Access Required"
        message={error.text}
        isUnauthorized
      />
    );
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-sm border border-status-critical/40 bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
          {error.text}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Organization Verification & Approval</CardTitle>
          <CardDescription>
            Review registered organizations, inspect license references, and
            approve, reject, or suspend platform access.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organization</TableHead>
                <TableHead>License</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Review Note</TableHead>
                <TableHead className="text-right">Decision</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {organizations.map((org) => (
                <TableRow key={org.id}>
                  <TableCell>
                    <div className="font-medium">{org.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {org.type.replace("_", " ")} · {org.city}, {org.state}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {org.licenseNumber ?? "—"}
                  </TableCell>
                  <TableCell>
                    <VerificationBadge status={org.verificationStatus} />
                  </TableCell>
                  <TableCell className="min-w-52">
                    <Input
                      placeholder={
                        org.verificationNotes ?? "Add review note..."
                      }
                      value={reviewNotes[org.id] ?? ""}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({
                          ...prev,
                          [org.id]: e.target.value,
                        }))
                      }
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReview(org.id, "VERIFIED")}
                        disabled={org.verificationStatus === "VERIFIED"}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleReview(org.id, "REJECTED")}
                        disabled={org.verificationStatus === "REJECTED"}
                      >
                        Reject
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Platform & Organization Users</CardTitle>
          <CardDescription>
            Manage user accounts, roles, and active access state.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Access</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="font-medium">{user.name}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {user.email}
                    </div>
                  </TableCell>
                  <TableCell>{user.city ?? "—"}</TableCell>
                  <TableCell className="font-mono text-xs uppercase">
                    {user.role}
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.isActive ? "ok" : "critical"}>
                      {user.isActive ? "ACTIVE" : "SUSPENDED"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleUser(user)}
                    >
                      {user.isActive ? "Suspend" : "Activate"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
