# RedHope Web Client Design System

This document is the single source of truth for visual design, UI patterns, and component conventions in `web_client/`. Read and follow it for every UI change, and update it whenever design tokens, patterns, or component standards evolve.

---

## 1. Aesthetic Direction: Minimalism & Swiss Style + Flat Design

- **Clarity & Precision:** Every element on the page must serve a functional purpose. Prefer structured layouts, strong alignment, and generous negative space over decorative clutter.
- **Swiss Grid & Hierarchy:**
  - Align content to consistent, predictable grid tracks and spacing increments.
  - Establish hierarchy primarily through **type scale, font weight, spacing, and contrast**—not ornamental containers.
- **Flat Surfaces:**
  - Use flat, solid surfaces with crisp `1px` borders (`border`) for separation instead of drop shadows (`shadow-*` should be avoided or `shadow-none`).
  - Avoid gradients, glassmorphism, and skeuomorphic depth cues.
  - Interactive states (hover, active, focus-visible) rely on subtle background/border/ink shifts and sharp focus rings, never bouncy or heavy elevation effects.

---

## 2. Color System (`src/app/globals.css`)

- **Single Source of Truth:** All colors live in `src/app/globals.css` via CSS custom properties and Tailwind CSS v4 `@theme` mappings.
- **Semantic Tokens (`src/app/globals.css`):**
  - Surfaces & Ink: `--background`, `--foreground`, `--surface`, `--surface-elevated`, `--muted`, `--muted-foreground`
  - Borders & Focus: `--border`, `--border-strong`, `--ring`
  - Brand & Actions: `--primary` (`#c81e1e` light / `#e03131` dark), `--primary-foreground`, `--destructive`, `--destructive-foreground`
  - Status Indicators: `--status-ok` / `--status-ok-bg`, `--status-warn` / `--status-warn-bg`, `--status-critical` / `--status-critical-bg`, `--status-info` / `--status-info-bg`
- **Rules:**
  - Never hardcode hex, `rgb()`, `hsl()`, or `oklch()` values inside React components or feature stylesheets.
  - Never use raw palette classes (e.g., `bg-red-600`, `text-zinc-500`) when a semantic token exists or should be defined in `globals.css` (e.g., `bg-background`, `text-foreground`, `bg-primary`, `text-muted-foreground`, `border-border`).
  - When introducing new semantic colors (e.g., brand primary, destructive, muted, surface/card, border), define both light and dark values in `src/app/globals.css` and expose them through `@theme inline`.

---

## 3. Typography

- **Fonts (`src/app/layout.tsx` & `src/app/globals.css`):**
  - Sans: `Geist` (`--font-geist-sans` -> `--font-sans`)
  - Mono: `Geist_Mono` (`--font-geist-mono` -> `--font-mono`)
- **Hierarchy:**
  - Use tight tracking and high-contrast weights for headings (`font-semibold` / `font-bold`, `tracking-tight`).
  - Use `font-mono` intentionally for codes, metrics, IDs, and tabular data (`tabular-nums`).

---

## 4. Tailwind CSS v4 Standards

- Use Tailwind CSS v4 syntax and utilities only.
- **Never use deprecated utilities** (e.g., avoid legacy v3 opacity utilities like `bg-opacity-*` / `text-opacity-*` in favor of `/opacity` modifiers like `bg-foreground/10`, avoid `flex-shrink-*` / `flex-grow-*` in favor of `shrink-*` / `grow-*`, and use `outline-hidden` / `shadow-xs` / `rounded-xs` etc. where applicable).
- Keep utility lists readable; extract repeated patterns into `src/components/ui/` components or variants rather than duplicating long class strings.

---

## 5. Component Architecture (`shadcn/ui`)

- **Location:** All base UI primitives live in `src/components/ui/` (`button.tsx`, `badge.tsx`, `card.tsx`, `input.tsx`, `progress.tsx`, `table.tsx`) following **shadcn/ui** structure and conventions (`cva` variants, `cn` helper in `src/lib/utils.ts`).
- **Composition:**
  - Build feature and page UIs by composing primitives from `src/components/ui/` rather than writing raw `<button>`, `<input>`, or ad-hoc modal/card markup.
  - Customize shadcn primitives to match the flat Swiss aesthetic (crisp borders, sharp or minimal consistent radius, flat surfaces, no heavy shadows).
  - Keep `src/components/ui/` strictly presentational and domain-agnostic; domain-specific components belong in feature modules.

---

## 6. Maintaining This Document

Update `design.md` in the same change whenever:
- Semantic color tokens or typography scales are added or modified in `src/app/globals.css` or `src/app/layout.tsx`.
- New `shadcn/ui` primitives or design patterns (navigation, forms, tables, dialogs) are established.
- Breakpoints, spacing conventions, or dark-mode rules change.
