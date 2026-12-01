import { AppShell } from "@/components/layout/app-shell";
import { InventoryManager } from "@/features/inventory/inventory-manager";

export default function InventoryPage() {
  return (
    <AppShell
      title="Blood Inventory Management"
      subtitle="Manage blood group availability, alert thresholds, and stock update history."
    >
      <InventoryManager />
    </AppShell>
  );
}
