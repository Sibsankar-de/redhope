import { AppShell } from "@/components/layout/app-shell";
import { StaffManager } from "@/features/staff/staff-manager";

export default function StaffPage() {
  return (
    <AppShell
      title="Staff & Roles"
      subtitle="Manage organization staff accounts, role assignments, and permission policies."
    >
      <StaffManager />
    </AppShell>
  );
}
