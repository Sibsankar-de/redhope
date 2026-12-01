"use client";

import * as React from "react";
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
  AdminUserRecord,
  OrganizationProfile,
  VerificationStatus,
} from "@/domain/types";
import { adminRepository } from "@/lib/data/local-repositories";

export function AdminConsole() {
  const [organizations, setOrganizations] = React.useState<
    OrganizationProfile[]
  >([]);
  const [users, setUsers] = React.useState<AdminUserRecord[]>([]);
  const [reviewNotes, setReviewNotes] = React.useState<Record<string, string>>(
    {},
  );

  const loadAdminData = React.useCallback(async () => {
    const [orgs, userList] = await Promise.all([
      adminRepository.listOrganizations(),
      adminRepository.listUsers(),
    ]);
    setOrganizations(orgs);
    setUsers(userList);
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      adminRepository.listOrganizations(),
      adminRepository.listUsers(),
    ]).then(([orgs, userList]) => {
      if (!active) return;
      setOrganizations(orgs);
      setUsers(userList);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleReview(orgId: string, status: VerificationStatus) {
    const note = reviewNotes[orgId] ?? "";
    await adminRepository.reviewOrganization(orgId, status, note);
    await loadAdminData();
  }

  async function handleToggleUser(userId: string) {
    await adminRepository.toggleUserActive(userId);
    await loadAdminData();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Organization Verification & Approval</CardTitle>
          <CardDescription>
            Review registered organizations, inspect license references, and
            approve or reject platform access.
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
                    {org.licenseNumber}
                  </TableCell>
                  <TableCell>
                    <VerificationBadge status={org.verificationStatus} />
                  </TableCell>
                  <TableCell className="min-w-52">
                    <Input
                      placeholder={org.verificationNotes || "Add review note..."}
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
                        onClick={() => handleReview(org.id, "approved")}
                        disabled={org.verificationStatus === "approved"}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleReview(org.id, "rejected")}
                        disabled={org.verificationStatus === "rejected"}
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
            Manage operator accounts, roles, and access state.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Organization</TableHead>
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
                  <TableCell>{user.organizationName}</TableCell>
                  <TableCell className="font-mono text-xs uppercase">
                    {user.role.replace("_", " ")}
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.active ? "ok" : "critical"}>
                      {user.active ? "ACTIVE" : "SUSPENDED"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleUser(user.id)}
                    >
                      {user.active ? "Suspend" : "Activate"}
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
