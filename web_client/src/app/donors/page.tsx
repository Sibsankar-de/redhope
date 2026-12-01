import { AppShell } from "@/components/layout/app-shell";
import { DonorManager } from "@/features/donors/donor-manager";

export default function DonorsPage() {
  return (
    <AppShell
      title="Donor Management"
      subtitle="Register donors, filter by blood group, and manage donation eligibility."
    >
      <DonorManager />
    </AppShell>
  );
}
