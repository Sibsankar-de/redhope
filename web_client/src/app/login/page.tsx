import { AppShell } from "@/components/layout/app-shell";
import { LoginForm } from "@/features/auth/login-form";

export default function LoginPage() {
  return (
    <AppShell
      title="Operator Sign In"
      subtitle="Authenticate with the RedHope backend API."
    >
      <LoginForm />
    </AppShell>
  );
}
