import * as React from "react";
import { cn } from "@/lib/utils";

export interface ProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  tone?: "primary" | "ok" | "warn";
}

const TONE_CLASS: Record<NonNullable<ProgressBarProps["tone"]>, string> = {
  primary: "bg-primary",
  ok: "bg-status-ok",
  warn: "bg-status-warn",
};

export function ProgressBar({
  value,
  max = 100,
  tone = "primary",
  className,
  ...props
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "h-2 w-full overflow-hidden rounded-xs border border-border bg-muted",
        className,
      )}
      {...props}
    >
      <div
        className={cn("h-full transition-all", TONE_CLASS[tone])}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
