import { AppShell } from "@/components/layout/app-shell";
import { TrustWorkspace } from "@/features/trust/trust-workspace";

export default function TrustPage() {
  return (
    <AppShell
      title="Trust & Integrity"
      subtitle="Organization verification compliance, request abuse prevention, and community feedback."
    >
      <TrustWorkspace />
    </AppShell>
  );
}
