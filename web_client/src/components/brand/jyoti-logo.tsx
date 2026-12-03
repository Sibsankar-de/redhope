import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export type JyotiLogoSize = "xs" | "sm" | "md" | "lg" | "xl";

const JYOTI_LOGO_SIZES: Record<JyotiLogoSize, string> = {
  xs: "size-4 rounded-xs",
  sm: "size-5 rounded-sm",
  md: "size-7 rounded-md",
  lg: "size-8 rounded-md",
  xl: "size-10 rounded-lg",
};

export interface JyotiLogoProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: JyotiLogoSize;
  alt?: string;
  priority?: boolean;
}

export function JyotiLogo({
  size = "md",
  alt = "Jyoti",
  priority = false,
  className,
  ...props
}: JyotiLogoProps) {
  return (
    <span
      data-slot="jyoti-logo"
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden",
        JYOTI_LOGO_SIZES[size],
        className,
      )}
      {...props}
    >
      <Image
        src="/jyoti_ai_logo.webp"
        alt={alt}
        width={785}
        height={785}
        priority={priority}
        className="size-full object-contain"
      />
    </span>
  );
}
