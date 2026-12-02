import { AppShell } from "@/components/layout/app-shell";
import { ReportsView } from "@/features/reports/reports-view";

export default function ReportsPage() {
  return (
    <AppShell
      title="Operational Reports"
      subtitle="Supply vs. demand analytics, request fulfilment rates, and camp performance."
    >
      <ReportsView />
    </AppShell>
  );
}
