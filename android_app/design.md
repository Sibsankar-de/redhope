# RedHope Android Application — UI/UX Design System

This document is the single source of truth for visual design, UI patterns, and Compose component conventions in `android_app/` (`com.redhope.app`). Read and follow it for every UI change, and update it whenever theme tokens, patterns, or component standards evolve.

---

## 1. Design Philosophy: Modern Green-First Native Android

- **Material Design 3 Foundation:** Inspired by modern fintech and healthcare apps—friendly, trustworthy, crisp, and accessible on Android smartphones (including budget devices and slower connections).
- **Card-Based Minimalism:**
  - Use rounded corners (`16.dp`–`20.dp` on cards/sheets, `12.dp` on buttons/inputs/chips) and subtle Material 3 elevation (`1.dp`–`2.dp`) rather than heavy drop shadows, excessive borders, or unnecessary dividers.
  - Drive hierarchy through **generous whitespace (`4.dp`/`8.dp`/`16.dp`/`24.dp`), modern typography, and soft surface contrast**.
- **Color Discipline:**
  - **Green is the dominant brand color.**
  - **Emergency Red (`#E94B52`)** is reserved strictly for blood-related indicators, emergency requests, and critical alerts.

---

## 2. Brand Colors & Theme Tokens (`com.redhope.app.ui.theme`)

- **Single Source of Truth:**
  - `app/src/main/java/com/redhope/app/ui/theme/Color.kt`
  - `app/src/main/java/com/redhope/app/ui/theme/Theme.kt`
  - `app/src/main/java/com/redhope/app/ui/theme/Type.kt`
  - `app/src/main/java/com/redhope/app/ui/theme/Tokens.kt`
- **Light Theme Palette:**
  - Primary green: `#168653`
  - Deep green (`onPrimaryContainer`): `#106B42`
  - Primary container: `#E3F3E9`
  - Secondary sage: `#82B69A`
  - Emergency red (`error` / `tertiary`): `#E94B52`
  - Background: `#F7FAF8`
  - Surface: `#FFFFFF`
  - Primary text (`onBackground` / `onSurface`): `#202C27`
  - Secondary text (`onSurfaceVariant`): `#718078`
- **Dark Theme Palette:**
  - Primary green: `#3ECF8E`, Primary container: `#10422B` (`#C7F2DA` on-container)
  - Secondary sage: `#6FA88A`
  - Emergency red: `#F87171`
  - Background: `#0D1512`, Surface: `#14201B`, Surface variant: `#1C2B24`
  - Primary text: `#ECF3EF`, Secondary text: `#9CB0A6`
- **Rules:**
  - Always consume colors via `MaterialTheme.colorScheme.*` and `LocalRedHopeStatusColors.current`, and text styles via `MaterialTheme.typography.*` (supporting dynamic font scaling).
  - Never hardcode `Color(0x...)` values or raw `TextStyle` definitions inside feature screens or reusable components.

---

## 3. Navigation & Android UX

- **Bottom Navigation Bar (4 Tabs):**
  1. **Home** (`HomeScreen`): Brand logo, top search & alerts actions, highlighted Emergency Blood Requests banner, Services grid, and Active Campaigns.
  2. **Explore** (`SearchScreen`): Quick blood search, natural-language search, verification tier & last-updated freshness badges.
  3. **Donate** (`CommunityScreen`): Donation camps, community drives, rural outreach, and Donor Hub access.
  4. **Profile** (`ProfileScreen` + `EditProfileScreen`): Placeholder `UserAvatar`, Reward Points & tier progress, Impact Overview stats, Recent Activity feed, and dedicated Edit Profile screen.
- **Jyoti AI Assistant:** Conveniently accessible via the white rounded `Ask Jyoti` FAB (collapsing its label on scroll) and Home services.
- **Native Android Standards:**
  - Edge-to-edge layout (`enableEdgeToEdge()`) respecting system bar and gesture insets.
  - Predictive back / consistent back navigation on non-home screens.
  - Minimum `48.dp` touch targets on all buttons and interactive controls.
  - Proper loading, error, offline, and empty states via `RedHopeEmptyState` and `RedHopeErrorBanner`.

---

## 4. Reusable Component Architecture (`com.redhope.app.ui.components`)

- `RedHopeCard`: Material 3 card with `16.dp` rounded corners and `1.dp`–`2.dp` subtle elevation (no heavy borders).
- `RedHopePrimaryButton`, `RedHopeOutlinedButton`, `RedHopeTextButton`: Material 3 buttons with `48.dp` minimum touch height and `12.dp` corners.
- `RedHopeTextField`: Outlined Material 3 input with subtle tinted container and inline validation error.
- `RedHopeStatusBadge`, `RedHopeSelectableChip`, `BloodGroupSelector`: Animated chips and clean status pills.
- `RedHopeScreenHeader`, `RedHopeSectionHeader`, `RedHopeProgressBar`: Clean headers (back button on non-home screens, no sub-header clutter) and rounded progress bars.
- `RedHopeLogo`, `RedHopeLogoFull`, `JyotiAiLogo`, `UserAvatar`: Brand logos and circular placeholder avatar.
- **No Deprecated APIs:** Always use current Material 3 (`androidx.compose.material3.*`) and Compose BOM APIs.
