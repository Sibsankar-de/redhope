import { AppShell } from "@/components/layout/app-shell";
import { AdminConsole } from "@/features/admin/admin-console";

export default function AdminPage() {
  return (
    <AppShell
      title="Administrative Console"
      subtitle="Verify and approve organizations and manage platform user accounts."
    >
      <AdminConsole />
    </AppShell>
  );
}
