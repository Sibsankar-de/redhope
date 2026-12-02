"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Building2,
  CalendarHeart,
  ClipboardList,
  Droplets,
  LineChart,
  LogIn,
  LogOut,
  Megaphone,
  Menu,
  Network,
  ShieldCheck,
  Sparkles,
  UserCog,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  clearAccessToken,
  getAccessToken,
  subscribeAuthChange,
} from "@/lib/auth/token";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: Activity },
  { href: "/assistant", label: "Jyoti AI", icon: Sparkles },
  { href: "/inventory", label: "Blood Inventory", icon: Droplets },
  { href: "/requests", label: "Blood Requests", icon: ClipboardList },
  { href: "/donors", label: "Donors & Donations", icon: Users },
  { href: "/camps", label: "Donation Camps", icon: CalendarHeart },
  { href: "/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/staff", label: "Staff & Roles", icon: UserCog },
  { href: "/reports", label: "Operational Reports", icon: BarChart3 },
  { href: "/analytics", label: "Analytics & Insights", icon: LineChart },
  { href: "/ecosystem", label: "Ecosystem & Partners", icon: Network },
  { href: "/trust", label: "Trust & Integrity", icon: BadgeCheck },
  { href: "/profile", label: "Organization Profile", icon: Building2 },
  { href: "/onboarding", label: "Onboarding", icon: UserPlus },
  { href: "/admin", label: "Admin Console", icon: ShieldCheck },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const token = React.useSyncExternalStore(
    subscribeAuthChange,
    getAccessToken,
    () => null,
  );
  const hasToken = Boolean(token);

  function handleSignOut() {
    clearAccessToken();
    router.push("/login");
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background text-foreground">
      <aside className="border-b md:border-b-0 md:border-r border-border bg-surface md:w-64 md:shrink-0 flex flex-col">
        <div className="flex h-14 items-center justify-between border-b border-border px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="h-3.5 w-3.5 bg-primary inline-block rounded-xs" />
            <span className="text-sm font-bold tracking-tight">REDHOPE</span>
            <span className="font-mono text-[10px] text-muted-foreground border border-border px-1.5 py-0.5 rounded-xs">
              ORG
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-1.5 text-muted-foreground hover:text-foreground"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav
          className={cn(
            "p-3 space-y-1 flex-1",
            mobileOpen ? "block" : "hidden md:block",
          )}
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-sm px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div
          className={cn(
            "border-t border-border p-3",
            mobileOpen ? "block" : "hidden md:block",
          )}
        >
          {hasToken ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 rounded-sm px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="border-b border-border bg-background px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            {subtitle ? (
              <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
            ) : null}
          </div>
          {actions ? (
            <div className="flex items-center gap-2">{actions}</div>
          ) : null}
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
