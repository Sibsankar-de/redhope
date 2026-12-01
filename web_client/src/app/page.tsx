import { AppShell } from "@/components/layout/app-shell";
import { DashboardOverview } from "@/features/dashboard/dashboard-overview";

export default function HomePage() {
  return (
    <AppShell
      title="Organization Dashboard"
      subtitle="Live blood inventory, incoming requests, and operational activity."
    >
      <DashboardOverview />
    </AppShell>
  );
}
