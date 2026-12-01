<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md

Instructions for AI coding agents working in `web_client/`. Follow both the root [AGENTS.md](../AGENTS.md) and this file.

## 1. Modularity & Code Quality

- **Strict scope & clean code:** Only make the changes explicitly asked for—do not write unnecessary code, unrequested features, speculative refactors, or bad/hacky code.
- **Follow a proper modular file structure:** Keep Next.js App Router pages/layouts thin and focused on routing and composition. Organize feature logic, domain types, API clients, hooks, and UI components into dedicated, single-responsibility modules rather than accumulating logic inside route files.
- **Server vs. Client boundaries:** Default to React Server Components. Keep `'use client'` boundaries small and pushed down to interactive leaf components.
- **Good LLD & clean code:** Define explicit TypeScript types/schemas at boundaries, isolate side effects, and never write bad or AI-tic comments (follow the root `AGENTS.md`).

## 2. Design System & UI Standards

- **Design governance:** Read [design.md](./design.md) before making any UI or styling changes. Always follow `design.md` and update it whenever you introduce or modify design tokens, layout patterns, or component conventions.
- **Fixed UI pattern — Minimalism & Swiss Style + Flat Design:**
  - Emphasize strict grid alignment, clear typographic hierarchy, generous whitespace, and crisp 1px borders/dividers.
  - Keep surfaces flat: avoid decorative drop shadows, heavy gradients, blur gimmicks, or skeuomorphic effects.
- **Colors from `globals.css` only:** Always use the semantic color tokens defined in `src/app/globals.css`. Never hardcode hex/RGB/OKLCH values or raw color utilities in components.
- **Latest Tailwind CSS classes only:** This project uses Tailwind CSS v4. Do not use deprecated Tailwind classes; always use current, standard Tailwind v4 utilities.
- **shadcn/ui components:** Use **shadcn/ui** for UI/UX primitives. Build and maintain reusable UI components inside `src/components/ui/` using shadcn conventions and compose feature UIs from those primitives for consistent design.

## 3. Verification

- Run `npm run lint` and `npm run build` in `web_client/` after making changes.
