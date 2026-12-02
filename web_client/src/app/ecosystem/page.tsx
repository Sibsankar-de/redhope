import { AppShell } from "@/components/layout/app-shell";
import { EcosystemWorkspace } from "@/features/ecosystem/ecosystem-workspace";

export default function EcosystemPage() {
  return (
    <AppShell
      title="Ecosystem & Partnerships"
      subtitle="Partner network, inter-organization mutual aid, authorized data feeds, and rural outreach."
    >
      <EcosystemWorkspace />
    </AppShell>
  );
}
