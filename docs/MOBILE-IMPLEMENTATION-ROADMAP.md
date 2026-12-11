# Convera — Mobile Application Implementation Roadmap

**Workspace:** `D:\Convera\convera-app`  
**Backend Reference:** `D:\Convera-backend` (Completed API + Socket.IO + Python Engine)  
**Last Updated:** 2026-12-06  

---

## 1. Target Architecture & Folder Plan

Preserve the working Expo SDK 58 `src/app/` router directory and `@/*` → `./src/*` alias, organizing feature modules, design system primitives, and backend adapters cleanly:

```text
D:\Convera\convera-app\
├── src\
│   ├── app\                          # Expo Router screens & navigators ONLY
│   │   ├── _layout.tsx               # Root providers (Gesture, SafeArea, Theme, Query, Fonts)
│   │   ├── index.tsx                 # Launch gate (Welcome vs Tabs)
│   │   ├── welcome.tsx               # "Everything You Need. One Place."
│   │   ├── (tabs)\
│   │   │   ├── _layout.tsx           # 4-Tab Custom BottomTabBar (Home, Tools, History, Settings)
│   │   │   ├── index.tsx             # Home screen
│   │   │   ├── tools.tsx             # All 14 Tools screen
│   │   │   ├── history.tsx           # Job History screen
│   │   │   └── settings.tsx          # Settings screen
│   │   ├── tools\
│   │   │   └── [toolId].tsx          # Dynamic Tool Detail & multi-step conversion workflow
│   │   ├── jobs\
│   │   │   └── [jobId].tsx           # Job Detail / Processing / Result screen
│   │   └── settings\
│   │       ├── privacy.tsx           # Privacy Policy screen
│   │       ├── terms.tsx             # Terms of Service screen
│   │       └── support.tsx           # Help & Support / About Convera
│   ├── design-system\
│   │   ├── colors\                   # Grayscale Light/Dark tokens + single Cobalt accent + semantic tokens
│   │   ├── typography\               # Inter font family tokens & type scale
│   │   ├── spacing\                  # 4px spacing scale, layout constants
│   │   ├── tokens\                   # Radius, hairline borders, restrained shadows, motion timings
│   │   └── themes\                   # ThemeContext & System/Light/Dark resolution
│   ├── components\
│   │   ├── ui\                       # Primitives: Button variants, Text, Cards, Inputs, Controls, Badge, Divider
│   │   ├── layout\                   # ScreenContainer, SafeAreaWrapper, ScrollContainer, SectionContainer, EmptyStateLayout
│   │   ├── navigation\               # Custom BottomTabBar, TabItem, NavigationHeader, ScreenHeader, BackButton
│   │   ├── files\                    # FilePickerCard, FileTypeIcon, FileMetadata, SelectedFileCard, UploadProgress, ConversionStatus, DownloadFileCard
│   │   ├── tools\                    # ToolCard, FeaturedToolCard, RecentFileCard, CategoryCard, CategoryHeader
│   │   └── feedback\                 # LoadingIndicator, SkeletonLoader, EmptyState, ErrorState, SuccessState, BottomSheet, ConfirmationDialog, ToastNotification
│   ├── features\
│   │   ├── home\                     # Home sections, search filter, quick access, recent summary
│   │   ├── tools\                    # Canonical 14-tool registry matching backend, option Zod schemas, workflow configs
│   │   ├── conversion\               # Tool Detail orchestration & specialized Merge/Split/Compress/Protect forms
│   │   ├── history\                  # Persisted job index + server sync + usage frequency counters
│   │   └── settings\                 # Cache measurement & purge, theme switcher, device ID diagnostics
│   ├── services\
│   │   ├── api\                      # Typed HTTP client, response envelope parser, HMAC-SHA256 signer, endpoints
│   │   ├── realtime\                 # Socket.IO /jobs client, reconnect handler, AppState foreground resync
│   │   ├── files\                    # Upload task progress, resumable download, local cache directory manager
│   │   └── storage\                  # Keychain/Keystore device identity (`expo-secure-store`)
│   ├── hooks\                        # Shared UI, responsive, accessibility & job lifecycle hooks
│   ├── store\                        # Zustand stores (theme preference, onboarding completion, local history cache)
│   ├── types\                        # API DTOs, domain models matching NestJS `nest-backend`
│   ├── utils\                        # Formatters, client MIME/extension/size/page-range validators, error mapper
│   └── constants\                    # Environment URL config, retention constants, size ceilings
├── assets\                           # Convera brand icons, splash icon, fonts
├── docs\                             # Mobile status, roadmap, and design decision docs
├── tests\                            # Jest + React Native Testing Library unit & component suites
├── app.config.ts                     # Dynamic Expo config (upgraded from app.json in Phase 10)
└── package.json
```

---

## 2. Dependency-Aware 10-Phase Implementation Plan

### Phase 1 — Design System Foundation *(Completed)*
- **Scope:**
  - Resolved pre-existing starter template TypeScript/ESLint errors cleanly (`src/types/css.d.ts`, `src/hooks/use-color-scheme.web.ts`, `src/components/app-tabs.web.tsx`).
  - Installed `lucide-react-native`, `react-native-svg`, `@expo-google-fonts/inter`, `@expo-google-fonts/plus-jakarta-sans` via `npx expo install`, plus Jest & `@testing-library/react-native` (`test` script).
  - Implemented token architecture (`src/design-system/`): Light/Dark grayscale palette, approved `#F6BE00` accent (`#09090B` ink), semantic tokens, typography scale, 4px spacing scale, radius tokens, elevation/motion tokens, and `DesignThemeProvider`.
  - Built core UI primitives cleanly via composition (`src/components/`): Layout, Typography, Buttons, Inputs, Navigation (`BottomTabBar`, `TabItem`, `NavigationHeader`, `BackButton`, `ScreenHeader`), Cards, File components, and Feedback components.
- **Verification:** `npx tsc --noEmit` (0 errors), `npx expo lint` (0 warnings/errors), `npm test -- --ci` (2 suites / 7 tests passed), `npx expo export --platform android` (1,639 modules bundled).

### Phase 2 — App Architecture and Navigation *(Completed)*
- **Scope:**
  - Installed `zustand`, `@react-native-async-storage/async-storage`, `expo-haptics` via `npx expo install`.
  - Built SSR-safe persisted Zustand store (`src/store/app.store.ts`) & `useHaptics` hook (`src/hooks/use-haptics.ts`).
  - Wired root `src/app/_layout.tsx` (direct 6-weight font loading, splash control, `GestureHandlerRootView`, `SafeAreaProvider`, `DesignThemeProvider`, synced React Navigation `ThemeProvider`, `StatusBar`).
  - Built custom `ConveraTabBar` (`Home`, `Tools`, `History`, `Settings`) wired via Expo Router `<Tabs backBehavior="initialRoute">` with Android keyboard auto-hide (`keyboardDidShow`/`keyboardDidHide`) and Expo SDK 58 `emitter` + `navigateToTab` contract.
  - Added launch gate (`index.tsx`), `welcome.tsx`, `(tabs)/`, `tools/[toolId].tsx`, `jobs/[jobId].tsx`, and `settings/{privacy,terms,support}.tsx`; switched `app.json` `web.output` to `"single"` to eliminate unnecessary SSR re-bundling and web hydration failures.
- **Verification:** `tsc --noEmit` (0 errors), `expo lint` (0 warnings/errors), Jest (`4 suites / 14 tests passed`), Web & Android Metro export checks passed.

### Phase 3 — Home Screen (and Welcome Screen) *(Completed)*
- **Scope:**
  - Built canonical 14-tool catalog matching `D:\Convera-backend` (`src/features/tools/registry.ts`, `tool-icons.tsx`, reusable 2-column `ToolGrid.tsx`), shared `ssr-storage.ts`, `formatters.ts`, and persisted `useHistoryStore` (zero fake history records).
  - Implemented full editorial Welcome screen (`src/app/welcome.tsx`: geometric monochrome emblem, *"Everything You Need. One Place."*, 3 privacy/capability highlights, `#F6BE00` `Get Started` CTA).
  - Implemented modular Home screen (`src/app/(tabs)/index.tsx` + `src/features/home/HomeSections.tsx`): Convera header + quick theme toggle, live tool & recent search, Featured Tools horizontal strip, Quick Access / Frequently Used 2-column grid, Category cards + All 14 Tools shortcut, and Recent Files with clean empty state.
- **Verification:** `tsc --noEmit` (0 errors), `expo lint` (0 warnings/errors), Jest (`6 suites / 20 tests passed`), Web Metro bundle (`28.4s`, 3,615 modules).

### Phase 4 — Tools Screen *(Completed)*
- **Scope:**
  - Built full-bleed borderless horizontal category filter chips (`All (14)`, `Documents (6)`, `Images (2)`, `Spreadsheets (2)`, `PDF Tools (4)`) in `ToolsFilterBar.tsx`.
  - Built `ToolsDirectory.tsx` organizing all 14 tools by category in responsive 2-column (phone) / 3-column (tablet) borderless `ToolGrid`, with empty filter/search state and reset action.
  - Wired `src/app/(tabs)/tools.tsx` syncing `?category=` params cleanly via derived state (zero `setState` inside `useEffect`).
- **Verification:** `tsc --noEmit` (0 errors), `expo lint` (0 warnings/errors), Jest (`7 suites / 23 tests passed`), Web Metro export (`30.2s`, 3,618 modules).

### Phase 5 — Tool Detail Screens and File Selection *(Completed)*
- **Scope:**
  - Installed `expo-document-picker`, `expo-image-picker`, `react-hook-form`, `@hookform/resolvers`, `zod` via `npx expo install`.
  - Built client file validation (`src/utils/file-validation.ts`), per-tool Zod option schemas & payload sanitizers matching `D:\Convera-backend` (`src/features/tools/schemas.ts`), and cross-platform pickers (`src/features/conversion/file-picker.ts`).
  - Built `SelectedFilesSection.tsx` (single-file preview + replace/remove; multi-file Merge PDF & Image to PDF list with move up/down ordering), `ToolOptionsPanel.tsx` (Compress presets, Protect password/confirm + permissions, Split ranges/all, OCR, Image/PDF/Office controls), `ConversionWorkflowScreen.tsx`, and `src/app/tools/[toolId].tsx`.
- **Verification:** `tsc --noEmit` (0 errors), `expo lint` (0 warnings/errors), Jest (`9 suites / 30 tests passed`), Web Metro export (`41.4s`, 3,729 modules).

### Phase 6 — Backend API Integration *(Completed)*
- **Scope:**
  - Installed `@tanstack/react-query`, `expo-file-system`, `expo-sharing`, `expo-secure-store`, `expo-crypto` via `npx expo install`.
  - Added `.env.example`, `src/constants/env.ts` (`EXPO_PUBLIC_API_BASE_URL` + Android emulator `10.0.2.2` dev fallback), `src/types/api.ts`, and `src/utils/error-mapper.ts`.
  - Implemented `hmac.ts` (RFC-2104 HMAC-SHA256 verified against Node crypto & RFC 4231 vectors), `device-identity.ts` (`expo-secure-store` Keychain/Keystore persistence), `api-client.ts` (auto device registration, HMAC signing, timeout & 401 re-registration recovery), `convera-api.ts` (all REST endpoints), and `file-transfer.ts` (SDK 58 `UploadTask` / Web XHR multipart byte progress, `File.downloadFileAsync`, `Sharing.shareAsync`, cache measurement/purge).
  - Wired `QueryClientProvider` (`_layout.tsx`), `useToolsCatalog`, and `useConversionSubmission` into `src/app/tools/[toolId].tsx`.
- **Verification:** `tsc --noEmit` (0 errors), `expo lint` (0 warnings/errors), Jest (`11 suites / 35 tests passed`), Web Metro export (`19.9s`, 3,816 modules).

### Phase 7 — Conversion Processing Experience *(Completed)*
- **Scope:**
  - Installed `socket.io-client` via `npx expo install`.
  - Implemented `src/services/realtime/socket-manager.ts` connecting to `/jobs` with `transports: ['websocket']` and dynamic HMAC handshake callback (`"WS\n/jobs\n${ts}\n${SHA256('')}"` regenerated per reconnect).
  - Built `src/features/jobs/stage-labels.ts`, `StageStepper.tsx`, `useJobLifecycle.ts` (Socket.IO subscription, 3s-delayed 2.5s polling fallback on disconnect, `AppState` active foreground reconciliation, cancel, retry, download progress, native Share Sheet), and `src/app/jobs/[jobId].tsx`.
- **Verification:** `tsc --noEmit` (0 errors), `expo lint` (0 warnings/errors), Jest (`12 suites / 37 tests passed`), Web Metro export (`31.6s`, 3,849 modules).

### Phase 8 — History and Settings *(Completed)*
- **Scope:**
  - Implemented cursor-paginated `ConveraApi.listJobs` sync merged cleanly with persisted local cached URIs (`src/features/history/history.utils.ts`, `useHistoryJobs.ts`), status filter pills (`All`, `Completed`, `Failed`, `Expired`), search, `HistoryJobCard` actions (`Download`, `Share`, `Retry`, `Delete`), and Clear Expired confirmation dialog (`src/app/(tabs)/history.tsx`).
  - Implemented Settings storage & privacy controls (`src/features/settings/cache-manager.ts`, `device-copy.ts`, `src/app/(tabs)/settings.tsx`, `src/app/settings/about.tsx`): `ThemeSelector`, live local cache size calculation & `Clear Local Cache` confirmation, 24-hour retention notice, copyable/shareable Device ID, and `About Convera`.
- **Verification:** `tsc --noEmit`, `expo lint`, Jest (`tests/history-and-settings.test.tsx` + full suite), Web Metro export check.

### Phase 9 — Polish and Quality Assurance *(Completed)*
- **Scope:**
  - Updated `IconButton` background/border radius to `Radius.full`, memoized `navTheme`, `ConveraTabBar` render callback, screen handlers, and `React.memo` list/grid cards (`ToolCard`, `FeaturedToolCard`, `CategoryCard`, `RecentFileCard`, `HistoryJobCard`, `DownloadFileCard`, `FileTypeIcon`).
  - Converted History list rendering to virtualized `FlatList`, extracted stable `FeaturedToolSeparator`, added `settings/about` route declaration, refined 360dp small-screen wrapping (`HomeSpotlightBanner`, `WelcomeScreen`, `DownloadFileCard`, `StageStepper`), and added Reanimated `FadeInSection` honoring `useReducedMotion`.
  - Added `tests/phase9-polish-and-qa.test.tsx` verifying circular `IconButton` geometry, responsive 360dp/820dp rendering, Reduce Motion behavior, and WCAG accessibility semantics.
- **Verification:** `tsc --noEmit`, `expo lint`, full Jest suite, single-worker Web Metro export check.

### Phase 10 — Production Readiness *(Completed)*
- **Scope:**
  - Replaced `app.json` with typed `app.config.ts` carrying **Convera** identity (`com.convera.app`, scheme `convera`), blocked legacy `READ_EXTERNAL_STORAGE`/`WRITE_EXTERNAL_STORAGE` permissions, configured light (`#FFFFFF`) and dark (`#09090B`) splash screens, generated custom monochrome + `#F6BE00` PNG icon, adaptive Android layers, dark/light splash icons, and favicon.
  - Upgraded `src/constants/env.ts` and `.env.example` with strict HTTPS & non-loopback validation for `staging`/`production`, created `eas.json` (`development`, `preview`, `production`), and added `tests/phase10-production-readiness.test.ts`.
- **Verification:** `npx expo-doctor` (20/20 pass), `npx tsc --noEmit`, `npx expo lint`, full Jest suite, and release bundle export check (`expo export`).
