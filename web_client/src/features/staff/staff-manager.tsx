"use client";

import * as React from "react";
import { toast } from "sonner";
import { UserCog } from "lucide-react";
import { AuthNotice } from "@/components/auth-notice";
import { StaffRoleBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  CreateStaffInput,
  PermissionKey,
  StaffMember,
  StaffRole,
} from "@/domain/types";
import { DEFAULT_ROLE_PERMISSIONS } from "@/lib/data/phase2-store";
import {
  getQueryErrorMessage,
  isUnauthorizedError,
} from "@/store/api/base-query";
import {
  useGetRolePermissionsQuery,
  useInviteStaffMutation,
  useListStaffQuery,
  useUpdateRolePermissionsMutation,
  useUpdateStaffMutation,
} from "@/store/features/community/community-api";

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
  const { data: staffData, error: staffError } = useListStaffQuery();
  const { data: matrix = DEFAULT_ROLE_PERMISSIONS } =
    useGetRolePermissionsQuery();
  const [inviteStaff, { isLoading: saving }] = useInviteStaffMutation();
  const [updateStaff] = useUpdateStaffMutation();
  const [updateRolePermissions] = useUpdateRolePermissionsMutation();

  const staff = Array.isArray(staffData) ? staffData : [];
  const [form, setForm] = React.useState<CreateStaffInput>(EMPTY_STAFF);
  const [inviteOpen, setInviteOpen] = React.useState(false);

  if (isUnauthorizedError(staffError)) {
    return (
      <AuthNotice
        message={getQueryErrorMessage(
          staffError,
          "You do not have permission to manage staff.",
        )}
        isUnauthorized
      />
    );
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    try {
      await inviteStaff(form).unwrap();
      setForm(EMPTY_STAFF);
      setInviteOpen(false);
      toast.success("Staff member invited.");
    } catch (err) {
      toast.error(getQueryErrorMessage(err, "Unable to add staff member."));
    }
  }

  async function handleRoleChange(id: string, role: StaffRole) {
    try {
      await updateStaff({ id, patch: { role } }).unwrap();
      toast.success("Staff role updated.");
    } catch (err) {
      toast.error(getQueryErrorMessage(err, "Failed to update staff role."));
    }
  }

  async function handleToggleActive(member: StaffMember) {
    try {
      await updateStaff({
        id: member.id,
        patch: { isActive: !member.isActive },
      }).unwrap();
      toast.success(
        `${member.name} ${member.isActive ? "deactivated" : "activated"}.`,
      );
    } catch (err) {
      toast.error(getQueryErrorMessage(err, "Failed to update staff status."));
    }
  }

  async function handleTogglePermission(role: StaffRole, key: PermissionKey) {
    const current = matrix[role] ?? [];
    const next = current.includes(key)
      ? current.filter((p) => p !== key)
      : [...current, key];
    await updateRolePermissions({ role, permissions: next });
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="directory" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="directory">
              Staff Directory ({staff.length})
            </TabsTrigger>
            <TabsTrigger value="permissions">Roles & Permissions</TabsTrigger>
          </TabsList>

          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger asChild>
              <Button size="sm">Add Staff Member</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Staff Member</DialogTitle>
                <DialogDescription>
                  Invite an authorized staff member and assign an initial role.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleInvite} className="space-y-4">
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
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="stf-phone">Phone (Optional)</Label>
                  <Input
                    id="stf-phone"
                    value={form.phone ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="stf-role">Role</Label>
                  <Select
                    value={form.role}
                    onValueChange={(value) =>
                      setForm({ ...form, role: value as StaffRole })
                    }
                  >
                    <SelectTrigger id="stf-role" className="w-full">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {STAFF_ROLES.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setInviteOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? "Adding..." : "Add Staff Member"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <TabsContent value="directory">
          <Card>
            <CardHeader>
              <CardTitle>Organization Staff Directory</CardTitle>
              <CardDescription>
                Manage team members, assign operational roles, and control
                portal access.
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
                          onValueChange={(value) =>
                            handleRoleChange(member.id, value as StaffRole)
                          }
                        >
                          <SelectTrigger
                            className="h-8 w-48 text-xs"
                            aria-label={`Role for ${member.name}`}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STAFF_ROLES.map((r) => (
                              <SelectItem key={r.value} value={r.value}>
                                {r.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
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
                  {staff.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="p-0">
                        <Empty className="py-10">
                          <EmptyHeader>
                            <EmptyMedia variant="icon">
                              <UserCog className="size-4" />
                            </EmptyMedia>
                            <EmptyTitle>No staff members yet</EmptyTitle>
                            <EmptyDescription>
                              Invite operators, coordinators, or inventory managers to your organization.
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
        </TabsContent>

        <TabsContent value="permissions">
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
        </TabsContent>
      </Tabs>
    </div>
  );
}
