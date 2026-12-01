# AGENTS.md

Instructions for AI coding agents working in `android_app/`. Follow both the root [AGENTS.md](../AGENTS.md) and this file.

## 1. Modularity & Code Quality

- **Strict scope & clean code:** Only make the changes explicitly asked for—do not write unnecessary code, unrequested features, speculative refactors, or bad/hacky code.
- **Follow a proper modular package structure:** Organize code cleanly by feature and architectural layer (UI screens/components, `ViewModel` state holders, domain use-cases/models, and data repositories/sources). Keep `MainActivity` and navigation hosts thin.
- **Unidirectional Data Flow (UDF):** Keep `@Composable` screens stateless where possible by hoisting state into `ViewModel`s, exposing immutable UI state, and passing explicit event callbacks.
- **Good LLD & clean code:** Define explicit Kotlin data classes, sealed UI states/events, and repository interfaces at boundaries. Isolate Android framework, network, and storage side effects from domain logic, and never write bad or AI-tic comments (follow the root `AGENTS.md`).

## 2. Design System & UI Standards

- **Design governance:** Read [design.md](./design.md) before making any UI or theme changes. Always follow `design.md` and update it whenever you introduce or modify theme tokens, layout patterns, or reusable UI components.
- **Fixed UI pattern — Minimalism & Swiss Style + Flat Design:**
  - Emphasize strict grid/spacing alignment, clear typographic hierarchy, generous whitespace, and crisp `1.dp` hairline borders/dividers.
  - Keep surfaces flat: use `0.dp` elevation and avoid heavy drop shadows, decorative gradients, or visual clutter.
- **Theme tokens only:** Always read colors, typography, and shapes from `MaterialTheme` (`com.redhope.app.ui.theme`) and centralized design tokens. Never hardcode `Color(0x...)` literals or inline font sizes inside screens or components.
- **Consistent reusable components:** Build shared, domain-agnostic UI primitives in a dedicated UI components package and compose feature screens from them for visual and behavioral consistency.
- **Modern Jetpack Compose & Material 3:** Use current Material 3 and Jetpack Compose APIs; do not use deprecated Compose or Material 2 APIs.

## 3. Verification

- Run `./gradlew test` and `./gradlew assembleDebug` in `android_app/` after making changes.
