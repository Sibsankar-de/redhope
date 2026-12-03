"use client";

import * as React from "react";

export interface NavOverride {
  title?: string;
  subtitle?: string | null;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  fullBleed?: boolean;
}

interface NavContextValue {
  override: NavOverride | null;
  setOverride: React.Dispatch<React.SetStateAction<NavOverride | null>>;
}

const NavContext = React.createContext<NavContextValue | null>(null);

export function NavProvider({ children }: { children: React.ReactNode }) {
  const [override, setOverride] = React.useState<NavOverride | null>(null);

  const value = React.useMemo(
    () => ({ override, setOverride }),
    [override],
  );

  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav(): NavContextValue {
  const ctx = React.useContext(NavContext);
  if (!ctx) {
    throw new Error("useNav must be used within a NavProvider");
  }
  return ctx;
}
