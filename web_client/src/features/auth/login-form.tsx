"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Activity, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { AppLogoFull } from "@/components/brand/app-logo";
import { JyotiLogo } from "@/components/brand/jyoti-logo";

interface PortalHighlight {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const PORTAL_HIGHLIGHTS: PortalHighlight[] = [
  {
    icon: (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary-subtle text-primary">
        <Activity className="h-4 w-4" />
      </span>
    ),
    title: "Live Inventory & Request Desk",
    description:
      "Manage blood group units, respond to emergency requests, and coordinate multi-org fulfilment.",
  },
  {
    icon: <JyotiLogo size="lg" />,
    title: "Jyoti Operational Briefs",
    description:
      "Query shortages, shelf-life alerts, and donation camp activity in natural language.",
  },
  {
    icon: (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary-subtle text-primary">
        <ShieldCheck className="h-4 w-4" />
      </span>
    ),
    title: "Verified Ecosystem & Trust",
    description:
      "Track verification tiers, partner collaborations, and donor recognition across regions.",
  },
];

export function LoginForm() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const profile = await signIn(email, password);
      router.push(profile.role === "ADMIN" ? "/admin" : "/");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Unable to sign in right now.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
      <div className="lg:col-span-6 space-y-5">
        <div className="space-y-2.5">
          <Badge variant="primary">Organization & Coordination Portal</Badge>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            Coordinated blood supply, built for clinical speed.
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Connect your blood bank, hospital, or NGO with nearby donors,
            partner organizations, and real-time emergency requests.
          </p>
        </div>

        <div className="space-y-3">
          {PORTAL_HIGHLIGHTS.map((item) => (
            <Card key={item.title} size="sm">
              <CardContent className="flex items-start gap-3.5">
                {item.icon}
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="lg:col-span-6">
        <Card>
          <CardHeader className="border-b border-border space-y-2">
            <AppLogoFull size="sm" showBadge={false} />
            <div>
              <CardTitle>Sign In to RedHope</CardTitle>
              <CardDescription>
                Sign in with your organization operator or platform admin account.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@organization.org"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </CardContent>
          <CardFooter className="justify-between">
            <Link
              href="/onboarding"
              className="text-xs font-medium text-primary hover:underline"
            >
              Register new organization
            </Link>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign In"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
