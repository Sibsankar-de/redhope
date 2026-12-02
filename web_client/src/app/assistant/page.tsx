import { AppShell } from "@/components/layout/app-shell";
import { JyotiWorkspace } from "@/features/assistant/jyoti-workspace";

export default function AssistantPage() {
  return (
    <AppShell
      title="Jyoti AI Assistant"
      subtitle="Natural-language operational queries, shortage & expiry insights, and guided organizational workflows."
    >
      <JyotiWorkspace />
    </AppShell>
  );
}
