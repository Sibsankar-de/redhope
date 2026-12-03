"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Building2,
  CalendarHeart,
  ChevronsUpDown,
  ClipboardList,
  Droplets,
  LineChart,
  LogOut,
  Megaphone,
  Network,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import { AppLogo, AppLogoFull } from "@/components/brand/app-logo";
import { JyotiLogo } from "@/components/brand/jyoti-logo";
import { NavProvider, useNav } from "@/components/layout/nav-context";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { isPublicAuthRoute, useAuth } from "@/lib/auth/auth-context";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

function JyotiNavIcon({ className }: { className?: string }) {
  return <JyotiLogo size="xs" className={className} />;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Operations",
    items: [
      { href: "/", label: "Dashboard", icon: Activity },
      { href: "/jyoti", label: "Jyoti", icon: JyotiNavIcon },
      { href: "/inventory", label: "Blood Inventory", icon: Droplets },
      { href: "/requests", label: "Blood Requests", icon: ClipboardList },
    ],
  },
  {
    label: "Community & Drives",
    items: [
      { href: "/donors", label: "Donors & Donations", icon: Users },
      { href: "/camps", label: "Donation Camps", icon: CalendarHeart },
      { href: "/campaigns", label: "Campaigns", icon: Megaphone },
    ],
  },
  {
    label: "Intelligence & Trust",
    items: [
      { href: "/reports", label: "Operational Reports", icon: BarChart3 },
      { href: "/analytics", label: "Analytics & Insights", icon: LineChart },
      { href: "/ecosystem", label: "Ecosystem & Partners", icon: Network },
      { href: "/trust", label: "Trust & Integrity", icon: BadgeCheck },
    ],
  },
  {
    label: "Organization",
    items: [
      { href: "/staff", label: "Staff & Roles", icon: UserCog },
      { href: "/profile", label: "Organization Profile", icon: Building2 },
    ],
  },
];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function SidebarBrand() {
  const { state, isMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;

  if (collapsed) {
    return (
      <div className="group/brand relative flex items-center justify-center">
        <Link
          href="/"
          className="flex items-center justify-center rounded-md py-1 outline-hidden transition-opacity group-hover/brand:opacity-0 group-focus-within/brand:opacity-0 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AppLogo size="sm" />
        </Link>
        <SidebarTrigger className="absolute inset-0 m-auto opacity-0 transition-opacity group-hover/brand:opacity-100 group-focus-within/brand:opacity-100" />
      </div>
    );
  }

  return (
    <div className="flex w-full items-center justify-between gap-2">
      <Link
        href="/"
        className="flex min-w-0 items-center rounded-md py-1 outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <AppLogoFull size="sm" />
      </Link>
      <SidebarTrigger className="hidden md:inline-flex shrink-0" />
    </div>
  );
}

function AppSidebar({ pathname }: { pathname: string }) {
  const { user, signOut } = useAuth();
  const { setOpenMobile } = useSidebar();

  const navGroups = React.useMemo(() => {
    if (user?.role !== "ADMIN") return NAV_GROUPS;
    return NAV_GROUPS.map((group) =>
      group.label === "Organization"
        ? {
            ...group,
            items: [
              ...group.items,
              { href: "/admin", label: "Admin Console", icon: ShieldCheck },
            ],
          }
        : group,
    );
  }, [user?.role]);

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3">
        <SidebarBrand />
      </SidebarHeader>

      <SidebarContent className="py-2">
        {navGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);

                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.label}
                        className={
                          active
                            ? "bg-primary-subtle text-primary font-semibold hover:bg-primary-subtle hover:text-primary"
                            : "text-muted-foreground hover:text-foreground"
                        }
                      >
                        <Link
                          href={item.href}
                          onClick={() => setOpenMobile(false)}
                        >
                          <Icon
                            className={
                              active ? "text-primary" : "text-muted-foreground"
                            }
                          />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-muted data-[state=open]:text-foreground"
                >
                  <Avatar className="size-7 rounded-md border border-border">
                    <AvatarFallback className="rounded-md bg-primary-subtle text-primary text-[11px] font-semibold">
                      {user ? getInitials(user.name) : "RH"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-xs leading-tight">
                    <span className="truncate font-semibold text-foreground">
                      {user?.name ?? "Operator"}
                    </span>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {user?.organization?.name ?? user?.role ?? "RedHope"}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="end"
                className="w-56"
              >
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {user?.name ?? "Operator"}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {user?.email ?? user?.role}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <Building2 className="mr-2 size-4" />
                    <span>Organization Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={signOut}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 size-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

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
  const { status, isAuthenticated } = useAuth();
  const onPublicRoute = isPublicAuthRoute(pathname);

  if (onPublicRoute) {
    if (status === "authenticated") {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground text-sm">
          Redirecting...
        </div>
      );
    }

    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <header className="border-b border-border bg-surface px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/login">
            <AppLogoFull size="sm" />
          </Link>
          <nav className="flex items-center gap-2">
            <Button
              asChild
              size="sm"
              variant={pathname === "/login" ? "default" : "outline"}
            >
              <Link href="/login">Sign In</Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant={pathname === "/onboarding" ? "default" : "outline"}
            >
              <Link href="/onboarding">Register Organization</Link>
            </Button>
          </nav>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-8 sm:py-10 max-w-6xl w-full mx-auto space-y-6">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            {subtitle ? (
              <p className="text-sm text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
          <Separator />
          {children}
        </main>
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm space-y-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-4 w-56" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground text-sm">
        Redirecting to sign in...
      </div>
    );
  }

  return (
    <NavProvider>
      <AuthenticatedShell
        pathname={pathname}
        title={title}
        subtitle={subtitle}
        actions={actions}
      >
        {children}
      </AuthenticatedShell>
    </NavProvider>
  );
}

function AuthenticatedShell({
  pathname,
  title,
  subtitle,
  actions,
  children,
}: {
  pathname: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { override } = useNav();
  const resolvedTitle = override?.title ?? title;
  const resolvedSubtitle =
    override?.subtitle !== undefined ? override.subtitle : subtitle;
  const resolvedIcon = override?.icon;
  const resolvedActions =
    override?.actions !== undefined ? override.actions : actions;

  return (
    <SidebarProvider>
      <AppSidebar pathname={pathname} />
      <SidebarInset className="bg-background min-w-0">
        <header className="sticky top-0 z-20 h-14 border-b border-border bg-surface px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <SidebarTrigger className="-ml-1 shrink-0 md:hidden" />
            <Separator orientation="vertical" className="h-4 shrink-0 md:hidden" />
            {resolvedIcon ? (
              <span className="shrink-0">{resolvedIcon}</span>
            ) : null}
            <div className="min-w-0 flex items-baseline gap-2.5">
              <h1 className="text-sm sm:text-base font-semibold tracking-tight text-foreground truncate">
                {resolvedTitle}
              </h1>
              {resolvedSubtitle ? (
                <p className="hidden md:block text-xs text-muted-foreground truncate">
                  {resolvedSubtitle}
                </p>
              ) : null}
            </div>
          </div>

          {resolvedActions ? (
            <div className="flex items-center gap-2 shrink-0">
              {resolvedActions}
            </div>
          ) : null}
        </header>

        <main
          className={
            override?.fullBleed
              ? "flex-1 w-full min-w-0"
              : "flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 max-w-6xl w-full mx-auto space-y-8"
          }
        >
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
