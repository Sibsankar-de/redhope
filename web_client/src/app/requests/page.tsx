import { AppShell } from "@/components/layout/app-shell";
import { RequestManager } from "@/features/requests/request-manager";

export default function RequestsPage() {
  return (
    <AppShell
      title="Blood Request Management"
      subtitle="Review emergency blood requests and coordinate organization responses."
    >
      <RequestManager />
    </AppShell>
  );
}
