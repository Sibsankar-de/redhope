# RedHope Android App Design System

This document is the single source of truth for visual design, UI patterns, and Compose component conventions in `android_app/` (`com.redhope.app`). Read and follow it for every UI change, and update it whenever theme tokens, patterns, or component standards evolve.

---

## 1. Aesthetic Direction: Minimalism & Swiss Style + Flat Design

- **Clarity & Precision:** Prioritize functional clarity, disciplined alignment, and generous whitespace over ornamental UI.
- **Swiss Grid & Spacing:**
  - Use a consistent `4.dp` / `8.dp` spacing scale (`8.dp`, `16.dp`, `24.dp`, `32.dp`) across all screens and components.
  - Drive hierarchy through **typography scale, weight, spacing, and surface contrast**.
- **Flat Surfaces:**
  - Default to `0.dp` tonal/shadow elevation on cards, sheets, and containers.
  - Separate surfaces with crisp `1.dp` `BorderStroke` hairlines (`outline` / `outlineVariant`) or subtle flat surface contrast rather than drop shadows.
  - Avoid decorative gradients and heavy visual effects.

---

## 2. Color & Theme Tokens (`com.redhope.app.ui.theme`)

- **Single Source of Truth:**
  - `app/src/main/java/com/redhope/app/ui/theme/Color.kt`
  - `app/src/main/java/com/redhope/app/ui/theme/Theme.kt`
  - `app/src/main/java/com/redhope/app/ui/theme/Type.kt`
  - `app/src/main/java/com/redhope/app/ui/theme/Tokens.kt`
- **Current Baseline Tokens:**
  - `Color.kt`: `RedPrimary`, `RedSecondary`, `RedTertiary`, `RedPrimaryLight`, `RedSecondaryLight`, `RedTertiaryLight`, Swiss neutral surface/border tokens (`SwissWhite`, `SwissOffWhite`, `SwissCharcoal`, `SwissBorderLight`, dark counterparts), and semantic status tokens (`StatusSuccess*`, `StatusWarning*`, `StatusInfo*`).
  - `Theme.kt`: `RedHopeTheme` (`DarkColorScheme`, `LightColorScheme`, `LocalRedHopeStatusColors`, `dynamicColor = false` by default to preserve the Swiss Red/White/Charcoal palette).
  - `Type.kt`: `Typography` (Material 3 SansSerif type scale).
  - `Tokens.kt`: `RedHopeSpacing` (`xs = 4.dp`, `sm = 8.dp`, `md = 16.dp`, `lg = 24.dp`, `xl = 32.dp`), `RedHopeStroke` (`hairline = 1.dp`, `emphasis = 1.5.dp`), and `RedHopeShapes`.
- **Rules:**
  - Always consume colors via `MaterialTheme.colorScheme.*` and text styles via `MaterialTheme.typography.*`.
  - Never hardcode `Color(0x...)` values or raw `TextStyle` definitions inside feature screens or reusable components; add new semantic tokens to `ui/theme/` instead.
  - Support both light and dark themes cleanly with accessible contrast ratios.

---

## 3. Component Architecture (Jetpack Compose & Material 3)

- **Reusable Primitives (`com.redhope.app.ui.components`):**
  - `RedHopeCard`: Flat `0.dp` elevation surface with `1.dp` hairline border.
  - `RedHopePrimaryButton`, `RedHopeOutlinedButton`, `RedHopeTextButton`: Flat Material 3 button wrappers.
  - `RedHopeTextField`: Outlined input with inline error text.
  - `RedHopeStatusBadge`, `RedHopeSelectableChip`, `BloodGroupSelector`: Semantic status badges and blood group filter/selection chips.
  - `RedHopeScreenHeader`, `RedHopeSectionHeader`, `RedHopeDivider`, `RedHopeProgressBar`: Swiss typographic headers, `1.dp` dividers, and flat `1.dp`-bordered linear progress bars for request fulfilment and camp capacity.
  - `RedHopeEmptyState`, `RedHopeErrorBanner`: Consistent empty and error states.
- **Stateless Composables:**
  - Reusable components and screen layouts must accept immutable state and lambda callbacks (`onClick`, `onValueChange`, etc.) plus a `modifier: Modifier = Modifier` parameter.
  - Keep side effects and state ownership in `ViewModel`s, not inside leaf composables.
- **No Deprecated APIs:** Always use current Material 3 (`androidx.compose.material3.*`) and Compose BOM APIs.

---

## 4. Maintaining This Document

Update `design.md` in the same change whenever:
- Color roles, typography styles, shapes, or spacing tokens are added or updated in `ui/theme/`.
- New reusable UI primitives or navigation/layout patterns are introduced.
- Theme behavior (such as `dynamicColor` defaults or dark-mode surface rules) changes.
