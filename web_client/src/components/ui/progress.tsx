"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Progress as ProgressPrimitive } from "radix-ui"

function Progress({
  className,
  value,
  indicatorClassName,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & {
  indicatorClassName?: string
}) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn(
        "relative flex h-2 w-full items-center overflow-x-hidden rounded-full bg-muted border border-border",
        className
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className={cn("size-full flex-1 bg-primary transition-all", indicatorClassName)}
        style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}

export interface ProgressBarProps
  extends React.ComponentProps<typeof ProgressPrimitive.Root> {
  value: number
  max?: number
  tone?: "primary" | "ok" | "warn"
}

const TONE_CLASS: Record<NonNullable<ProgressBarProps["tone"]>, string> = {
  primary: "bg-primary",
  ok: "bg-status-ok",
  warn: "bg-status-warn",
}

function ProgressBar({
  value,
  max = 100,
  tone = "primary",
  className,
  ...props
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)))

  return (
    <Progress
      value={pct}
      className={className}
      indicatorClassName={TONE_CLASS[tone]}
      {...props}
    />
  )
}

export { Progress, ProgressBar }
