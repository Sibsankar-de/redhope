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

- **Runtime & Tooling:** Node.js ESM (`"type": "module"`), NestJS v12 (`@nestjs/platform-express`), TypeScript 6, Prisma ORM 7 (`@prisma/client`, `@prisma/adapter-pg`), PostgreSQL 17, Zod (`StandardSchemaValidationPipe`), Vitest (unit & e2e), `oxlint` (`--type-aware`), Prettier.
- **Core Infrastructure & Cross-Cutting:**
  - `src/main.ts` — Application bootstrap (CORS enabled, shutdown hooks, global `StandardSchemaValidationPipe`, listens on `PORT`, default `3000`).
  - `src/config/settings.ts` — Typed environment configuration (`DATABASE_URL`, `PORT`, `JWT_SECRET`, `JWT_EXPIRES_IN_SECONDS`, and optional `OPENROUTER_API_KEY`, `OPENROUTER_TEXT_MODEL`, `OPENROUTER_TTS_MODEL`, `AI_TIMEOUT_MS`).
  - `src/app.module.ts` — Root NestJS module registering `PrismaModule`, feature modules, and global `JwtAuthGuard` + `RolesGuard` via `APP_GUARD`.
  - `src/prisma/prisma.module.ts`, `src/prisma/prisma.service.ts` — Global database module wrapping `PrismaClient` with `PrismaPg` and NestJS `OnModuleInit`/`OnModuleDestroy` lifecycle hooks.
  - `src/common/` — Shared auth guards/decorators (`@Public()`, `@Roles()`, `@CurrentUser()`, `JwtAuthGuard`, `RolesGuard`), Node `crypto`-based `scrypt` password hashing and HMAC-SHA256 JWT utilities, Haversine distance calculation, and shared Zod schemas (`bloodGroupSchema`, `paginationQuerySchema`, `locationSearchQuerySchema`).
  - `prisma/schema/`, `prisma7.config.ts` — Multi-file Prisma ORM 7 PostgreSQL schema (`schema.prisma`, `user.prisma`, `organization.prisma`, `inventory.prisma`, `donor.prisma`, `request.prisma`, `notification.prisma`, `camp.prisma`, `campaign.prisma`, `ai.prisma`, `phase4.prisma`) generating the client to `src/generated/prisma/`.
  - `docker-compose.yml` — Local PostgreSQL 17 service (`postgres:17-alpine`) for development.
- **Feature Modules (`src/modules/`, versioned under `/api/v1`):**
  - `auth/` — User registration & login, organization onboarding (creates `ORGANIZATION` user, `PENDING` organization, and 8 initialized blood inventory rows), and `/auth/me`.
  - `users/` — Authenticated user profile retrieval and updates.
  - `organizations/` — Organization profile management, activity/inventory dashboard, operational reports (`/organizations/me/reports`), staff & role-permission management (`/organizations/me/staff`, `OrganizationAccessService`), and public verified organization discovery (with optional Haversine radius filtering).
  - `inventory/` — Blood group availability management with transactional `InventoryHistory` audit logging, plus public `/api/v1/blood/search` by blood group and location.
  - `donors/` — Self-service donor registration/profile management and organization/admin donor management.
  - `donations/` — Donation record management, donor donation history (`/donations/me`), automated donor milestones & recognition (`DonorMilestone`), 90-day cooldown eligibility tracking, and donation reminder dispatch.
  - `camps/` — Donation camp creation/management, public location-based camp discovery (`/camps`), camp registration & check-in management, and camp reminder notifications.
  - `campaigns/` — Community blood donation campaign creation/management (`/campaigns`) and user participation/pledges.
  - `requests/` — Emergency blood request creation with auto-distribution to nearby verified organizations & matching donors, location-based request discovery (`/requests/nearby`), request prioritization, donor matching & donor responses, progress timeline updates, requester-responder messaging, fulfilment tracking, shareable request summaries (`/requests/share/:shareCode`), and organization responses.
  - `notifications/` — In-app notification listing, read-state management, and per-user notification preferences (`/notifications/preferences`).
  - `admin/` — Admin user status management and organization verification/approval workflow.
  - `ai/` — Phase 3 Jyoti AI assistant & intelligent platform module (`/api/v1/ai/*` and `/api/v1/ai/organization/*`): multilingual FAQ & navigation guidance, multi-turn conversation persistence (`AiConversation`, `AiMessage`), natural-language search across blood inventory/organizations/camps, conversational blood request extraction & creation, personalized camp recommendations & user guidance, and organization AI insights (inventory availability, shortages, aging/expiry risk, request/donation/camp summaries, and workflow assistance) with optional Gemini LLM integration (`AiLlmProvider`) and deterministic domain fallback.
  - `analytics/` — Phase 4 advanced organization & ecosystem analytics (`/api/v1/analytics/*`): organization performance overview, inventory trends & movement reports, inventory lot tracking (`InventoryLot`) and expiring/aging inventory insights, donation statistics, request fulfilment analytics, camp conversion analytics, community activity reports, and admin ecosystem overview.
  - `partnerships/` — Phase 4 ecosystem expansion & inter-organization collaboration (`/api/v1/partnerships/*` and `/api/v1/ecosystem/*`): organization partnership proposals & lifecycle (`OrganizationPartnership`), inter-organization collaboration/transfer requests (`CollaborationRequest`), and external authorized blood availability sources (`ExternalAvailabilitySource`).
  - `community/` — Phase 4 community engagement, accessibility & outreach (`/api/v1/community/*`): personalized awareness & regional campaign recommendations, volunteer participation & hours tracking (`VolunteerParticipation`), verified donor recognition directory & donor verification, supported regional languages metadata, and rural/underserved outreach discovery.
  - `trust/` — Phase 4 trust, verification & platform safety (`/api/v1/trust/*`): abuse reporting & admin moderation (`AbuseReport`), blood request verification, inventory data freshness indicators (`FRESH`, `AGING`, `STALE`, `UNKNOWN`), community feedback & ratings (`CommunityFeedback`), and organization verification tiers (`VerificationTier`).
- **LLD Conventions:**
  - Organize each domain capability as a NestJS feature module (`src/modules/<feature>/` or `src/<feature>/`) with clear separation between:
    - `*.controller.ts` (HTTP routing, schema validation, response mapping)
    - `*.service.ts` / use-case classes (business logic)
    - `dto/` & `schemas/` (input/output contracts)
    - `repositories/` or data-access adapters (database/external I/O)
  - Use ESM relative imports ending in `.js` as required by the project configuration.
  - Co-locate unit tests as `*.spec.ts` beside implementation files.

### 3.2 `web_client/` (Next.js Web App)

- **Runtime & Tooling:** Next.js 16 (App Router), React 19 (with `babel-plugin-react-compiler`), TypeScript 5, Redux Toolkit & RTK Query (`@reduxjs/toolkit`, `react-redux`), Tailwind CSS v4 (`@tailwindcss/turbopack`), ESLint 9 (`eslint-config-next`), `lucide-react`, `sonner`, `class-variance-authority`, `clsx`, `tailwind-merge`.
- **Phase 1, Phase 2, Phase 3 & Phase 4 Architecture:**
  - `src/app/` — App Router pages and layouts:
    - `/` (`page.tsx`) — Organization dashboard, activity overview, and Jyoti AI operational brief.
    - `/assistant` — Jyoti AI Assistant workspace for natural-language organizational queries, inventory/shortage/expiry insights, request/donation/camp summaries, and guided workflow shortcuts.
    - `/inventory` — Blood inventory, availability thresholds, and stock update history.
    - `/requests` — Blood request filtering/prioritization, fulfilment tracking, multi-org response desk, donor coordination, and coordination notes.
    - `/donors` — Donor network activity (90-day eligibility & availability) and donation record ledger.
    - `/camps` — Donation camp creation, status management, and camp registration/check-in workflow.
    - `/campaigns` — Community awareness and targeted blood drive campaign management.
    - `/staff` — Organization staff directory, role assignment, and role-permission matrix.
    - `/reports` — Operational reports (supply vs. demand, fulfilment rates, camp conversion) with CSV/JSON export.
    - `/analytics` — Phase 4 advanced organization analytics: blood availability trends, inventory movement & 48h freshness indicators, expiring/aging inventory insights, request fulfilment by urgency, donation component statistics, camp conversion analytics, and composite organization performance scorecard.
    - `/ecosystem` — Phase 4 ecosystem expansion & collaboration: partner network directory (blood banks, hospitals, NGOs, community organizations), inter-organization mutual-aid & stock transfer coordination, authorized external/government data source feeds, and regional/rural outreach coverage.
    - `/trust` — Phase 4 trust & platform integrity: multi-point organization verification checklist, request integrity & abuse prevention review queue, and community feedback resolution loop.
    - `/profile` — Organization profile management and verification submission.
    - `/onboarding` — New organization registration flow.
    - `/admin` — Platform administration for user access and organization verification/approval.
  - `src/domain/` — Pure domain models (`types.ts`), blood compatibility/eligibility rules (`blood.ts`), Jyoti AI operational intelligence & query engine (`jyoti-engine.ts`), Phase 4 analytics engine (`analytics.ts`), and repository contracts (`repositories.ts`).
  - `src/lib/api/` & `src/lib/data/` — Typed HTTP client (`client.ts`), API-first repositories (`repositories.ts`), localStorage-backed Phase 2 fallback store (`phase2-store.ts`), Phase 3 Jyoti AI fallback store (`phase3-ai-store.ts`), and Phase 4 ecosystem/trust store (`phase4-store.ts`) behind `src/domain/repositories.ts`.
  - `src/store/` — Redux Toolkit store (`index.ts`, `hooks.ts`, `provider.tsx`), RTK Query root API & base query (`api/redhope-api.ts`, `api/base-query.ts`), and modular feature slices/injected APIs (`features/auth/`, `features/dashboard/`, `features/inventory/`, `features/requests/`, `features/donors/`, `features/community/`, `features/intelligence/`, `features/admin/`).
  - `src/components/ui/` — Domain-agnostic `shadcn/ui` primitives (`alert`, `avatar`, `badge`, `breadcrumb`, `button`, `card`, `dialog`, `dropdown-menu`, `input`, `label`, `progress`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `sonner`, `table`, `tabs`, `textarea`, `tooltip`).
  - `src/components/layout/` & `src/components/status-badge.tsx` — App shell navigation and status badge mappings.
  - `src/features/` — Feature modules (`dashboard/`, `assistant/`, `inventory/`, `requests/`, `donors/`, `camps/`, `campaigns/`, `staff/`, `reports/`, `analytics/`, `ecosystem/`, `trust/`, `organization/`, `admin/`).
- **LLD Conventions:**
  - Keep `src/app/` focused on routing, layouts, loading/error boundaries, and page composition.
  - Place reusable UI primitives, feature components, API client adapters, and domain types into dedicated modules (`src/features/<feature>/`, `src/components/`, `src/domain/`, `src/lib/`).
  - Separate server/data-fetching concerns from interactive client components (`'use client'`), keeping client boundaries as small and leaf-level as possible.
  - Check `node_modules/next/dist/docs/` before using or changing Next.js 16 APIs (see `web_client/AGENTS.md`).

### 3.3 `android_app/` (Native Android App)

- **Runtime & Tooling:** Kotlin (`2.2.21`), Android Gradle Plugin (`9.0.1`), Jetpack Compose (BOM `2025.12.00`), Material 3, Navigation Compose (`2.9.0`), Lifecycle ViewModel Compose (`2.10.0`), Java 17 target, `compileSdk = 36`, `minSdk = 24`, `targetSdk = 36`.
- **Application ID / Namespace:** `com.redhope.app`.
- **Phase 1, Phase 2, Phase 3 & Phase 4 Package Structure (`app/src/main/java/com/redhope/app/`):**
  - `domain/` — Pure Kotlin domain models (`BloodGroup`, `UserProfile`, `DonorRegistration`, `Organization` with `VerificationTier` & `DataFreshnessLevel`, `BloodAvailability`, `BloodRequest` with verification & `RequestFlagReason`, `RequestResponder`, `RequestProgressUpdate`, `ShareableRequestFormatter`, `DonationRecord`, `DonorMilestone`, `DonorStats` with `VerifiedDonorRecognition`, `ShareableDonorBadgeFormatter`, `DonorNetworkCalculator`, `DonationCamp`, `CommunityCampaign`, `RegionalInitiative`, `VolunteerRole`, `PersonalizedAwareness`, `AwarenessEngine`, `AppNotification`, `NotificationPreferences`, `JyotiModels` with 10 regional languages, `EcosystemModels`: `EcosystemPartner`, `PartnerCategory`, `CommunityFeedback`, `EcosystemPreferences`), pure-Kotlin AI/NLP engine (`domain/jyoti/`: `JyotiNlpParser`, `JyotiKnowledgeBase`, `JyotiAssistantEngine`), `Validators`, and repository interfaces (`AuthRepository`, `ProfileRepository`, `OrganizationRepository`, `BloodRequestRepository`, `DonorNetworkRepository`, `CommunityRepository`, `NotificationRepository`, `JyotiRepository`, `EcosystemRepository`).
  - `data/` — Remote HTTP + JSON repositories (`ApiClient`, `ApiDtos`, `Phase2ApiDtos`, `Phase3ApiDtos`, `RemoteAuthProfileRepository`, `RemoteOrganizationRepository`, `RemoteBloodRequestRepository`, `RemoteDonorNetworkRepository`, `RemoteCommunityRepository`, `RemoteNotificationRepository`, `RemoteJyotiRepository`, `RemoteEcosystemRepository`) using `OkHttp` + `kotlinx.serialization`, `SharedPreferencesTokenStore` (`TokenStore`) for JWT session persistence, `LocalPhase2Store` (`SharedPreferences` + JSON) for offline/Phase 2 local persistence, `LocalJyotiStore` for persisting Jyoti language preferences and conversation history alongside on-device NLP/AI fallback, and `LocalEcosystemStore` for Phase 4 ecosystem partners, regional initiatives, community feedback, and rural/regional accessibility preferences.
  - `di/AppContainer.kt` — Manual dependency container wiring `TokenStore`, `LocalPhase2Store`, `LocalJyotiStore`, `LocalEcosystemStore`, `ApiClient` (`BuildConfig.API_BASE_URL`), and repositories into `RedHopeApp`.
  - `ui/theme/` — Web-client aligned Emerald/Slate/Crimson & flat+neumorphic design tokens (`Color.kt`, `Type.kt`, `Tokens.kt`, `Theme.kt`).
  - `ui/components/` — Reusable stateless Compose primitives (`Neumorphic.kt`, `RedHopeLogo.kt`, `RedHopeCard`, `RedHopeButtons`, `RedHopeTextField`, `RedHopeBadge`, `BloodGroupSelector`, `RedHopeHeader`, `RedHopeProgressBar`, `RedHopeStates`).
  - `ui/navigation/RedHopeApp.kt` — `NavHost`-based navigation for unauthenticated (`onboarding`, `login`, `register` 4-slide interactive wizard) and authenticated (`search`, `organization_detail`, `requests`, `request_detail`, `create_request`, `community`, `donor_hub`, `notifications`, `notification_preferences`, `profile`, `jyoti`, `ecosystem_partners`) flows, with an `Ask Jyoti` flat+neumorphic action button featuring `JyotiAiLogo` and deep-linked AI navigation targets.
  - `ui/feature/` — Feature modules (`auth/`, `search/`, `requests/`, `community/`, `donor/`, `notifications/`, `profile/`, `jyoti/`, `ecosystem/`) each containing immutable state, `ViewModel`, and stateless `@Composable` screens, including natural-language blood search & data freshness/verification badges (`SearchScreen`, `OrganizationDetailScreen`), Quick Fill emergency request extraction (`CreateRequestScreen`), request verification & abuse-prevention flagging (`RequestDetailScreen`), personalized camp/awareness recommendations, rural outreach filtering & regional volunteer initiatives (`CommunityScreen`), verified donor recognition & shareable badges (`DonorNetworkScreen`), accessibility & 10-language regional settings (`ProfileScreen`), the multilingual Jyoti AI assistant (`JyotiScreen`), and the partner/feedback hub (`EcosystemPartnersScreen`).
  - `app/src/test/` & `app/src/androidTest/` — JUnit unit tests (validators, repositories, ViewModels, Phase 3 Jyoti, Phase 4 Ecosystem) and Compose/Espresso instrumented tests.
- **LLD Conventions:**
  - Follow unidirectional data flow (UDF): Screen/UI state -> `ViewModel` -> Repository -> Data sources (in-memory/network/local).
  - Keep `@Composable` functions stateless where possible by hoisting state and passing immutable state objects + event callbacks.
  - Separate UI models from network/persistence DTOs at the repository boundary.

---

## 4. Maintaining This Document

Update `architecture.md` in the same PR/change whenever:
- A new feature module, backend service, database, or queue is introduced.
- Authentication, authorization, or API versioning patterns are established.
- Shared contracts, state management, or navigation architectures are added to `web_client/` or `android_app/`.
- External third-party services or infrastructure dependencies are integrated.
