import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-medium font-mono tracking-tight",
  {
    variants: {
      variant: {
        default: "border-border bg-muted text-foreground",
        outline: "border-border bg-transparent text-foreground",
        ok: "border-status-ok/30 bg-status-ok-bg text-status-ok",
        warn: "border-status-warn/30 bg-status-warn-bg text-status-warn",
        critical:
          "border-status-critical/30 bg-status-critical-bg text-status-critical",
        info: "border-status-info/30 bg-status-info-bg text-status-info",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
