import { AppShell } from "@/components/layout/app-shell";
import { CampaignManager } from "@/features/campaigns/campaign-manager";

export default function CampaignsPage() {
  return (
    <AppShell
      title="Community Campaigns"
      subtitle="Plan and track awareness campaigns and targeted blood collection drives."
    >
      <CampaignManager />
    </AppShell>
  );
}
