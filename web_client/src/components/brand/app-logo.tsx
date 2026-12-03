import * as React from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type LogoSize = "sm" | "md" | "lg";

const LOGO_ICON_SIZES: Record<LogoSize, string> = {
  sm: "size-7",
  md: "size-8",
  lg: "size-10",
};

const LOGO_FULL_HEIGHTS: Record<LogoSize, string> = {
  sm: "h-6 w-auto",
  md: "h-7 w-auto",
  lg: "h-9 w-auto",
};

export interface AppLogoProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: LogoSize;
}

export function AppLogo({ size = "md", className, ...props }: AppLogoProps) {
  return (
    <span
      data-slot="app-logo"
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md",
        LOGO_ICON_SIZES[size],
        className,
      )}
      {...props}
    >
      <Image
        src="/redhope_logo.webp"
        alt="RedHope"
        width={539}
        height={539}
        priority
        className="size-full object-contain"
      />
    </span>
  );
}

export interface AppLogoFullProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: LogoSize;
  showBadge?: boolean;
  badgeText?: string;
}

export function AppLogoFull({
  size = "md",
  showBadge = true,
  badgeText = "ORG",
  className,
  ...props
}: AppLogoFullProps) {
  return (
    <div
      data-slot="app-logo-full"
      className={cn("inline-flex items-center gap-2 min-w-0", className)}
      {...props}
    >
      <Image
        src="/redhope_logo_full.webp"
        alt="RedHope"
        width={1322}
        height={276}
        priority
        className={cn("object-contain", LOGO_FULL_HEIGHTS[size])}
      />
      {showBadge ? (
        <Badge
          variant="primary"
          className="font-mono text-[10px] px-1.5 py-0 h-4 uppercase tracking-wider shrink-0"
        >
          {badgeText}
        </Badge>
      ) : null}
    </div>
  );
}
