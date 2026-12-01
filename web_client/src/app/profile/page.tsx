import { AppShell } from "@/components/layout/app-shell";
import { ProfileManager } from "@/features/organization/profile-manager";

export default function ProfilePage() {
  return (
    <AppShell
      title="Organization Profile & Verification"
      subtitle="Manage organization identity, operating hours, and accreditation status."
    >
      <ProfileManager />
    </AppShell>
  );
}
