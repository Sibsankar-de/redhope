import { AppShell } from "@/components/layout/app-shell";
import { AnalyticsWorkspace } from "@/features/analytics/analytics-workspace";

export default function AnalyticsPage() {
  return (
    <AppShell
      title="Analytics & Insights"
      subtitle="Blood availability trends, inventory movement, expiry risks, camp conversion, and organization performance."
    >
      <AnalyticsWorkspace />
    </AppShell>
  );
}
