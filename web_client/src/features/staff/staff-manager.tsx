"use client";

import * as React from "react";
import { StaffRoleBadge } from "@/components/status-badge";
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
import { Input, Label, Select } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  CreateStaffInput,
  PermissionKey,
  RolePermissionMatrix,
  StaffMember,
  StaffRole,
} from "@/domain/types";
import { staffRepository } from "@/lib/api/repositories";
import { DEFAULT_ROLE_PERMISSIONS } from "@/lib/data/phase2-store";

const STAFF_ROLES: { value: StaffRole; label: string }[] = [
  { value: "ORG_ADMIN", label: "Organization Admin" },
  { value: "COORDINATOR", label: "Request & Donor Coordinator" },
  { value: "INVENTORY_MANAGER", label: "Inventory Manager" },
  { value: "CAMP_MANAGER", label: "Camp & Campaign Manager" },
  { value: "STAFF_VIEWER", label: "Read-Only Viewer" },
];

const PERMISSION_LABELS: { key: PermissionKey; label: string }[] = [
  { key: "manage_inventory", label: "Manage Blood Inventory" },
  { key: "manage_requests", label: "Respond to Blood Requests" },
  { key: "coordinate_donors", label: "Dispatch & Coordinate Donors" },
  { key: "manage_donations", label: "Record Donations" },
  { key: "manage_camps", label: "Manage Donation Camps" },
  { key: "manage_campaigns", label: "Manage Campaigns" },
  { key: "manage_staff", label: "Manage Staff & Roles" },
  { key: "view_reports", label: "View Operational Reports" },
  { key: "manage_profile", label: "Edit Organization Profile" },
];

const EMPTY_STAFF: CreateStaffInput = {
  name: "",
  email: "",
  phone: "",
  role: "COORDINATOR",
};

export function StaffManager() {
  const [staff, setStaff] = React.useState<StaffMember[]>([]);
  const [matrix, setMatrix] = React.useState<RolePermissionMatrix>(
    DEFAULT_ROLE_PERMISSIONS,
  );
  const [form, setForm] = React.useState<CreateStaffInput>(EMPTY_STAFF);
  const [saving, setSaving] = React.useState(false);

  const loadData = React.useCallback(async () => {
    const [staffList, permMatrix] = await Promise.all([
      staffRepository.listStaff(),
      staffRepository.getRolePermissions(),
    ]);
    setStaff(staffList);
    setMatrix(permMatrix);
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      staffRepository.listStaff(),
      staffRepository.getRolePermissions(),
    ]).then(([staffList, permMatrix]) => {
      if (!active) return;
      setStaff(staffList);
      setMatrix(permMatrix);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    setSaving(true);
    try {
      await staffRepository.inviteStaff(form);
      setForm(EMPTY_STAFF);
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(id: string, role: StaffRole) {
    await staffRepository.updateStaff(id, { role });
    await loadData();
  }

  async function handleToggleActive(member: StaffMember) {
    await staffRepository.updateStaff(member.id, {
      isActive: !member.isActive,
    });
    await loadData();
  }

  async function handleTogglePermission(role: StaffRole, key: PermissionKey) {
    const current = matrix[role] ?? [];
    const next = current.includes(key)
      ? current.filter((p) => p !== key)
      : [...current, key];
    const updated = await staffRepository.updateRolePermissions(role, next);
    setMatrix(updated);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Organization Staff Directory</CardTitle>
            <CardDescription>
              Manage team members, assign operational roles, and control portal
              access.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Change Role</TableHead>
                  <TableHead className="text-right">Access</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div className="font-medium">{member.name}</div>
                      <div className="text-xs font-mono text-muted-foreground">
                        {member.email}
                        {member.phone ? ` · ${member.phone}` : ""}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StaffRoleBadge role={member.role} />
                    </TableCell>
                    <TableCell>
                      <Badge variant={member.isActive ? "ok" : "critical"}>
                        {member.isActive ? "ACTIVE" : "INACTIVE"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={member.role}
                        onChange={(e) =>
                          handleRoleChange(
                            member.id,
                            e.target.value as StaffRole,
                          )
                        }
                        className="h-8 w-44 text-xs"
                        aria-label={`Role for ${member.name}`}
                      >
                        {STAFF_ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleActive(member)}
                      >
                        {member.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <form onSubmit={handleInvite}>
          <Card>
            <CardHeader>
              <CardTitle>Add Staff Member</CardTitle>
              <CardDescription>
                Invite an authorized staff member and assign an initial role.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="stf-name">Full Name</Label>
                <Input
                  id="stf-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="stf-email">Work Email</Label>
                <Input
                  id="stf-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="stf-phone">Phone (Optional)</Label>
                <Input
                  id="stf-phone"
                  value={form.phone ?? ""}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="stf-role">Role</Label>
                <Select
                  id="stf-role"
                  value={form.role}
                  onChange={(e) =>
                    setForm({ ...form, role: e.target.value as StaffRole })
                  }
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </Select>
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={saving}>
                {saving ? "Adding..." : "Add Staff Member"}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Roles & Permissions Matrix</CardTitle>
          <CardDescription>
            Configure capabilities granted to each organization role.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Permission</TableHead>
                {STAFF_ROLES.map((r) => (
                  <TableHead key={r.value} className="text-center">
                    {r.value.replace("_", " ")}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {PERMISSION_LABELS.map((perm) => (
                <TableRow key={perm.key}>
                  <TableCell className="font-medium text-xs">
                    {perm.label}
                  </TableCell>
                  {STAFF_ROLES.map((role) => {
                    const enabled = (matrix[role.value] ?? []).includes(
                      perm.key,
                    );
                    const lockedAdmin =
                      role.value === "ORG_ADMIN" &&
                      perm.key === "manage_staff";
                    return (
                      <TableCell key={role.value} className="text-center">
                        <Button
                          type="button"
                          size="sm"
                          variant={enabled ? "default" : "outline"}
                          disabled={lockedAdmin}
                          onClick={() =>
                            handleTogglePermission(role.value, perm.key)
                          }
                          className="h-7 px-2.5 text-xs font-mono"
                        >
                          {enabled ? "ALLOW" : "DENY"}
                        </Button>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
