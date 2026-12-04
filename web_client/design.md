# RedHope Web Client Design System

This document is the single source of truth for visual design, UI patterns, and component conventions in `web_client/`. Read and follow it for every UI change, and update it whenever design tokens, patterns, or component standards evolve.

---

## 1. Aesthetic Direction: Clinical Swiss Minimalism + Flat Design

RedHope's interface is modeled after modern medical SaaS and blood-bank coordination platforms: high-clarity, zero-clutter operational workspaces where life-critical inventory and emergency requests are scannable in milliseconds.

- **Clarity & Precision:** Every element on the page must serve a functional purpose. Prefer structured 12-column grids, strong alignment, and generous negative space over decorative clutter.
- **Swiss Grid & Hierarchy:**
  - Align content to consistent, predictable grid tracks (`grid-cols-12`, `gap-4` / `gap-6`) and spacing increments.
  - Establish hierarchy primarily through **type scale, font weight, spacing, and contrast**—not ornamental containers.
- **Flat Surfaces:**
  - Use flat, solid surfaces with crisp `1px` borders (`border-border`) for separation instead of decorative drop shadows.
  - Avoid heavy gradients, glassmorphism, and skeuomorphic depth cues.
  - Interactive states (hover, active, focus-visible) rely on subtle background/border/ink shifts and sharp focus rings (`ring-ring/50`), never bouncy or heavy elevation effects.

---

## 2. Color System (`src/app/globals.css`)

- **Single Source of Truth:** All colors live in `src/app/globals.css` via CSS custom properties and Tailwind CSS v4 `@theme inline` mappings. Both light (`:root`) and dark (`.dark`) tokens are defined.
- **Clinical Slate & Emerald Green Palette:**
  - **Canvas & Surfaces (Light):** `--background` (`#f8fafc`), `--surface` / `--card` (`#ffffff`), `--surface-elevated` (`#ffffff`), `--muted` / `--secondary` (`#f1f5f9`)
  - **Ink (Light):** `--foreground` (`#0f172a`), `--muted-foreground` (`#475569`) — WCAG AA compliant contrast
  - **Borders & Focus:** `--border` (`#e2e8f0`), `--border-strong` (`#cbd5e1`), `--ring` (`#047857`)
  - **Brand & Primary Action:** `--primary` (`#047857`, Emerald Green), `--primary-foreground` (`#ffffff`), `--primary-subtle` (`#ecfdf5`) — used for primary actions, active navigation, and brand identity
  - **Destructive:** `--destructive` (`#dc2626`), `--destructive-foreground` (`#ffffff`)
  - **Semantic Status Tokens:**
    - `ok` (Available / Verified / Fulfilled): `--status-ok` (`#15803d`), `--status-ok-bg` (`#f0fdf4`)
    - `warn` (Low Stock / Pending / Expiring): `--status-warn` (`#b45309`), `--status-warn-bg` (`#fffbeb`)
    - `critical` (Critical / Out of Stock / Urgent): `--status-critical` (`#b91c1c`), `--status-critical-bg` (`#fef2f2`)
    - `info` (Open / Planned / Informational): `--status-info` (`#0369a1`), `--status-info-bg` (`#f0f9ff`)
  - **Sidebar Tokens:** `--sidebar`, `--sidebar-foreground`, `--sidebar-primary`, `--sidebar-accent`, `--sidebar-border`, `--sidebar-ring`
- **Rules:**
  - Never hardcode hex, `rgb()`, `hsl()`, or `oklch()` values inside React components or feature stylesheets.
  - Never use raw palette classes (e.g., `bg-red-600`, `text-slate-500`) when a semantic token exists in `globals.css`.

---

## 3. Brand Identity (`src/components/brand/`)

- **`AppLogo` (`app-logo.tsx`):** Compact square mark rendering `/redhope_logo.webp` (`539x539`) supporting `size="sm" | "md" | "lg"`. Used in collapsed sidebar rails, mobile triggers, and compact brand slots.
- **`AppLogoFull` (`app-logo.tsx`):** Full horizontal lockup rendering `/redhope_logo_full.webp` (`1322x276`) with an optional `ORG` badge (`showBadge`, `badgeText`).
- **`JyotiLogo` (`jyoti-logo.tsx`):** Square brand mark for Jyoti AI rendering `/jyoti_ai_logo.webp` (`785x785`) supporting `size="xs" | "sm" | "md" | "lg" | "xl"`. Used in sidebar navigation (`xs`), assistant message headers (`sm`), workspace/brief headers (`md`), and login portal highlights (`lg`).

---

## 4. Typography

- **Fonts (`src/app/layout.tsx` & `src/app/globals.css`):**
  - Sans: `Geist` (`--font-geist-sans` -> `--font-sans`, `--font-heading`)
  - Mono: `Geist_Mono` (`--font-geist-mono` -> `--font-mono`)
- **Hierarchy:**
  - Page titles: `text-base` to `text-xl`, `font-semibold`, `tracking-tight`.
  - KPI metrics & blood-group unit counts: `text-2xl` / `text-3xl`, `font-mono font-bold tabular-nums` so numbers align cleanly and never jitter on live updates.
  - Status badges & metadata: `text-[11px]`, `font-mono uppercase tracking-wider`.

---

## 5. Tailwind CSS v4 Standards

- Use Tailwind CSS v4 syntax and utilities only (`@import "tailwindcss";`, `@theme inline`, `@custom-variant dark`).
- **Never use deprecated utilities** (use `/opacity` modifiers like `bg-foreground/10`, `shrink-*` / `grow-*`, `size-*` for equal width/height, `outline-hidden`).
- Keep utility lists readable; extract repeated patterns into `src/components/ui/` components or domain-level components.

---

## 6. Component Architecture (`shadcn/ui`)

- **Location:** All base UI primitives live in `src/components/ui/` managed via **shadcn/ui** (`components.json`, `radix-nova` style):
  - Layout & Navigation: `sidebar.tsx`, `breadcrumb.tsx`, `sheet.tsx`, `separator.tsx`, `tabs.tsx`
  - Overlays & Menus: `dialog.tsx`, `dropdown-menu.tsx`, `tooltip.tsx`
  - Data & Feedback: `card.tsx`, `table.tsx`, `badge.tsx`, `alert.tsx`, `sonner.tsx`, `progress.tsx`, `skeleton.tsx`, `avatar.tsx`
  - Forms & Actions: `button.tsx`, `checkbox.tsx`, `input.tsx`, `select.tsx`, `textarea.tsx`, `label.tsx`
- **Composition Rules:**
  - Build feature and page UIs by composing primitives from `src/components/ui/` rather than writing raw `<button>`, `<select>`, or ad-hoc modal markup.
  - Keep `src/components/ui/` strictly presentational and domain-agnostic; domain-specific components (e.g., `status-badge.tsx`, `app-logo.tsx`, `app-shell.tsx`) belong in `src/components/` or `src/features/`.

---

## 7. Layout & Domain UI Patterns

- **Application Shell (`src/components/layout/app-shell.tsx`):**
  - Authenticated workspace uses `SidebarProvider` + collapsible `Sidebar` (`collapsible="icon"`) + `SidebarInset` + `SidebarRail`.
  - Top header bar includes `SidebarTrigger`, `Breadcrumb` (section group + current page), and page-level `actions`.
  - Sidebar footer hosts the organization/operator `DropdownMenu` with account details and Sign Out action.
  - Public auth routes (`/login`, `/onboarding`) use a clean centered split-grid layout with `AppLogoFull` in the top bar.
- **Dashboard & Blood Inventory:**
  - **Zone A (KPI Row):** 4-column grid of flat metric cards with icon accents and `tabular-nums` values.
  - **Zone B (Blood Group Matrix):** 8-column responsive grid (`A+` through `O-`) with clear unit counts and zero-ambiguity `AvailabilityBadge` pills.
  - **Zone C (Live Operations):** 2-column split for Open Blood Requests and Recent Inventory Activity, followed by the Jyoti AI operational brief.
- **Blood Requests (`/requests`):**
  - A segmented `Button` pair (`secondary` for the active option, `ghost` otherwise, `aria-pressed`) switches scope between **Routed to us** (default) and **All requests**.
  - Request cards show `InventoryMatchBadge` beside urgency and status. Routed cards add a hairline-separated mono row: `RoutingStatusBadge`, the organization's compatible stock, and donor alert/acceptance counts.
  - The side column stacks Response Desk → `DonorResponsesPanel` (accepted donors first; phone shown only once a donor agrees) → coordination panel.
  - Status pills follow the existing semantic mapping: `ok` = stock available / donor can donate, `warn` = partial stock, `critical` = no stock / declined, `info` = new or alerted.

---

## 8. Maintaining This Document

Update `design.md` in the same change whenever:
- Semantic color tokens or typography scales are added or modified in `src/app/globals.css` or `src/app/layout.tsx`.
- New `shadcn/ui` primitives or design patterns (navigation, forms, tables, dialogs) are established.
- Breakpoints, spacing conventions, or dark-mode rules change.
