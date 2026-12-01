import { AppShell } from "@/components/layout/app-shell";
import { OnboardingForm } from "@/features/organization/onboarding-form";

export default function OnboardingPage() {
  return (
    <AppShell
      title="Organization Onboarding"
      subtitle="Register a new blood bank, hospital, NGO, or clinic on RedHope."
    >
      <OnboardingForm />
    </AppShell>
  );
}
