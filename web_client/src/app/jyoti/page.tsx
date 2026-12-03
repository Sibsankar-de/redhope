import { AppShell } from "@/components/layout/app-shell";
import { JyotiWorkspace } from "@/features/assistant/jyoti-workspace";

export default function JyotiPage() {
  return (
    <AppShell title="Jyoti">
      <JyotiWorkspace />
    </AppShell>
  );
}
