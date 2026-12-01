# AGENTS.md

Instructions for AI coding agents working in the **RedHope** repository.

## 1. Core Engineering Standards

### Scope & Code Discipline
- **Only do what is asked.** Make only the changes explicitly requested. Do not add unrequested features, speculative refactors, extra abstractions, dead code, or unrelated edits.
- **No unnecessary or bad code.** Keep every line purposeful, clean, and maintainable. Do not introduce workarounds, hacks, duplicated logic, or sloppy implementations.

### Simplicity
- **Don't make things complicated.** Prefer simple, direct, and readable solutions over unnecessary abstractions, wrappers, factories, or over-engineering.

### Modularity
- **Always write modular code.** Decompose features into small, cohesive, single-responsibility modules, functions, and components with explicit boundaries.
- Keep files focused and readable. Split large files or functions by responsibility rather than letting logic accumulate in entrypoints, controllers, screens, or god-services.
- Isolate side effects (network calls, database I/O, filesystem access, OS APIs) behind clear abstractions so business logic stays pure and testable.
- Avoid duplicating logic across modules; extract shared helpers or domain primitives when two or more places share the same rule.

### Low-Level Design (LLD)
- **Good LLD is required for every change.** Before writing code, design the types, interfaces, module boundaries, and data flow.
- **Explicit contracts:** Define strict request/response schemas, DTOs, domain models, and interface signatures at module boundaries. Never pass untyped `any` / `Record<string, unknown>` bags through internal layers.
- **Dependency direction:** Depend on abstractions/interfaces rather than concrete implementations where boundaries exist (e.g., transport/UI -> application/use-cases -> domain <- infrastructure/data).
- **Uniform handling:** Prefer data-driven mappings, strategy tables, or shared pipelines over sprawling `if/else` or `switch` chains for variants.
- **Explicit error handling:** Use typed/domain errors and handle failure paths deliberately at the right boundary. Never swallow errors silently.
- **State & lifecycle:** Keep state minimal, localized, and predictable. Derive values rather than syncing redundant state.

### Comments & Documentation
- **Do NOT write bad or AI-tic comments.**
  - Never add narrator comments that restate what the code does (e.g., `// Initialize state`, `// Loop through items`, `// Return the user`, `// Handle click event`).
  - Never add section-banner fluff (`// ==================== HELPERS ====================`), step-by-step tutorial comments (`// Step 1: Validate input`), or placeholder/apology comments (`// This handles edge cases`, `// Added for modularity`).
  - Never leave stale or speculative comments.
- **Only comment the *why*:** Write a brief comment only when explaining a non-obvious invariant, constraint, workaround, or trade-off that cannot be expressed through clear naming and types.
- **Docstrings:** Keep public API/interface docstrings concise and focused on contract and behavior, not implementation narration.

## 2. Architecture Governance

- Read [architecture.md](./architecture.md) before making structural changes or adding new modules.
- Respect the module boundaries, layering, and conventions defined in `architecture.md`.
- Update `architecture.md` whenever you introduce a new top-level module, service, persistence layer, external integration, or cross-cutting architectural pattern.

## 3. Repository Structure & Subproject Rules

RedHope is a multi-client monorepo with three subprojects:

- `backend/` — NestJS v12 (ESM, TypeScript, Vitest, oxlint). Also read `backend/AGENTS.md`.
- `web_client/` — Next.js v16 (App Router, React 19, TypeScript, Tailwind CSS v4, ESLint). Also read `web_client/AGENTS.md`.
- `android_app/` — Android app (Kotlin, Jetpack Compose, Material 3, Gradle Kotlin DSL).

When working inside a subproject, follow **both** this root `AGENTS.md` and the subproject's `AGENTS.md`.

## 4. Verification Expectations

- Run the relevant linter, typecheck, and tests for every subproject you modify:
  - `backend/`: `npm run lint`, `npm test`, `npm run build`
  - `web_client/`: `npm run lint`, `npm run build`
  - `android_app/`: `./gradlew test` / `./gradlew assembleDebug`
- Cover new or changed behavior with focused unit tests; do not rely on unverified changes.
