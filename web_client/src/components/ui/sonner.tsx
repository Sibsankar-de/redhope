"use client";

import * as React from "react";
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ theme = "light", ...props }: ToasterProps) => {
  return (
    <Sonner
      theme={theme}
      richColors
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--error-bg": "var(--status-critical-bg)",
          "--error-text": "var(--status-critical)",
          "--error-border": "var(--status-critical)",
          "--success-bg": "var(--status-ok-bg)",
          "--success-text": "var(--status-ok)",
          "--success-border": "var(--status-ok)",
          "--warning-bg": "var(--status-warn-bg)",
          "--warning-text": "var(--status-warn)",
          "--warning-border": "var(--status-warn)",
          "--info-bg": "var(--status-info-bg)",
          "--info-text": "var(--status-info)",
          "--info-border": "var(--status-info)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast font-sans text-sm shadow-none border",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
