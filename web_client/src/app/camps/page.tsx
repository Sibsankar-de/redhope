import { AppShell } from "@/components/layout/app-shell";
import { CampManager } from "@/features/camps/camp-manager";

export default function CampsPage() {
  return (
    <AppShell
      title="Donation Camps"
      subtitle="Create blood donation camps, manage capacity, and check in registered donors."
    >
      <CampManager />
    </AppShell>
  );
}
