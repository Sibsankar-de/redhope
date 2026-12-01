# RedHope Architecture

This document defines the overall system architecture, repository structure, and low-level design (LLD) standards for **RedHope**. Keep it up to date as modules, services, and integrations evolve.

---

## 1. System Overview

RedHope is structured as a multi-client platform with a unified backend API and two client applications:

```text
redhope/
├── backend/       # NestJS 12 API server (ESM, TypeScript)
├── web_client/    # Next.js 16 web application (React 19, Tailwind CSS v4)
└── android_app/   # Native Android application (Kotlin, Jetpack Compose)
```

### High-Level Topology

```text
+------------------+       HTTPS / JSON       +-------------------+
|   web_client/    | -----------------------> |                   |
|  (Next.js App)   |                          |     backend/      |
+------------------+                          |   (NestJS API)    |
                                              |                   |
+------------------+       HTTPS / JSON       |                   |
|   android_app/   | -----------------------> |                   |
| (Kotlin Compose) |                          +-------------------+
+------------------+
```

---

## 2. Cross-Cutting Architectural Principles

1. **Modular Feature Boundaries:** Group code by domain feature/capability rather than dumping files into global `utils/` or `services/` folders. Each module owns its public interface, domain logic, and internal helpers.
2. **Strict Layering & Dependency Direction:**
   - **Presentation / Transport** (Controllers, Next.js Routes/UI, Compose Screens) translates external input/output and delegates to application/domain logic. It must not contain business rules or direct persistence queries.
   - **Application / Domain** encapsulates use cases, validation rules, and domain models independent of transport or UI frameworks.
   - **Infrastructure / Data** implements persistence, external APIs, and platform integrations behind interfaces defined by the domain/application layer.
3. **Contract-First Boundaries:** Validate all untrusted inputs at the edge (HTTP payloads, query params, env config, client API responses) using explicit schemas/types before passing data inward.
4. **Testability by Design:** Pure domain logic must be unit-testable without booting HTTP servers, browsers, or Android instrumentation.

---

## 3. Subproject Architectures

### 3.1 `backend/` (NestJS API)

- **Runtime & Tooling:** Node.js ESM (`"type": "module"`), NestJS v12 (`@nestjs/platform-express`), TypeScript 6, Prisma ORM 7 (`@prisma/client`, `@prisma/adapter-pg`), PostgreSQL 17, `@nestjs/config`, Vitest (unit & e2e), `oxlint` (`--type-aware`), Prettier.
- **Current Baseline:**
  - `src/main.ts` — Application bootstrap (enables shutdown hooks, listens on `PORT`, default `3000`).
  - `src/app.module.ts` — Root NestJS module (`ConfigModule.forRoot({ isGlobal: true })`, `PrismaModule`).
  - `src/prisma/prisma.module.ts`, `src/prisma/prisma.service.ts` — Global database module wrapping `PrismaClient` with `PrismaPg` and NestJS `OnModuleInit`/`OnModuleDestroy` lifecycle hooks.
  - `prisma/schema.prisma`, `prisma7.config.ts` — Prisma ORM 7 PostgreSQL schema and CLI config generating the client to `src/generated/prisma/`.
  - `docker-compose.yml` — Local PostgreSQL 17 service (`postgres:17-alpine`) for development.
  - `src/app.controller.ts`, `src/app.service.ts` — Baseline sample controller/service.
  - `test/app.e2e-spec.ts` — E2E test setup using Vitest + Supertest.
- **LLD Conventions:**
  - Organize each domain capability as a NestJS feature module (`src/modules/<feature>/` or `src/<feature>/`) with clear separation between:
    - `*.controller.ts` (HTTP routing, schema validation, response mapping)
    - `*.service.ts` / use-case classes (business logic)
    - `dto/` & `schemas/` (input/output contracts)
    - `repositories/` or data-access adapters (database/external I/O)
  - Use ESM relative imports ending in `.js` as required by the project configuration.
  - Co-locate unit tests as `*.spec.ts` beside implementation files.

### 3.2 `web_client/` (Next.js Web App)

- **Runtime & Tooling:** Next.js 16 (App Router), React 19 (with `babel-plugin-react-compiler`), TypeScript 5, Tailwind CSS v4 (`@tailwindcss/turbopack`), ESLint 9 (`eslint-config-next`).
- **Current Baseline:**
  - `src/app/layout.tsx` — Root layout.
  - `src/app/page.tsx` — Root page.
  - `src/app/globals.css` — Global Tailwind styles.
- **LLD Conventions:**
  - Keep `src/app/` focused on routing, layouts, loading/error boundaries, and page composition.
  - Place reusable UI primitives, feature components, API client adapters, and domain types into dedicated modules (e.g., `src/features/<feature>/`, `src/components/`, `src/lib/`).
  - Separate server/data-fetching concerns from interactive client components (`'use client'`), keeping client boundaries as small and leaf-level as possible.
  - Check `node_modules/next/dist/docs/` before using or changing Next.js 16 APIs (see `web_client/AGENTS.md`).

### 3.3 `android_app/` (Native Android App)

- **Runtime & Tooling:** Kotlin (`2.2.21`), Android Gradle Plugin (`9.0.1`), Jetpack Compose (BOM `2025.12.00`), Material 3, Java 17 target, `compileSdk = 36`, `minSdk = 24`, `targetSdk = 36`.
- **Application ID / Namespace:** `com.redhope.app`.
- **Current Baseline:**
  - `app/src/main/` — Android application entrypoint, Compose UI, and resources.
  - `app/src/test/` & `app/src/androidTest/` — JUnit unit tests and Compose/Espresso instrumented tests.
- **LLD Conventions:**
  - Follow unidirectional data flow (UDF): Screen/UI state -> `ViewModel` -> Repository/UseCase -> Data sources (network/local).
  - Keep `@Composable` functions stateless where possible by hoisting state and passing immutable state objects + event callbacks.
  - Separate UI models from network/persistence DTOs at the repository boundary.

---

## 4. Maintaining This Document

Update `architecture.md` in the same PR/change whenever:
- A new feature module, backend service, database, or queue is introduced.
- Authentication, authorization, or API versioning patterns are established.
- Shared contracts, state management, or navigation architectures are added to `web_client/` or `android_app/`.
- External third-party services or infrastructure dependencies are integrated.
