# Convera — Mobile Design & Architecture Decisions

**Last Updated:** 2026-12-06  
**Status:** Approved for Phase 1 Implementation  

---

## 1. Approved Single Accent Color & Accessibility Rationale

Following Section 4 of the Convera UI/UX direction, the application uses a **95%+ neutral grayscale palette** paired with **one timeless, warm precision accent color**:

- **Approved Accent Name:** **Warm Amber / Sovereign Gold**
- **Primary CTA Fill (Light & Dark):** `#F6BE00`
- **Pressed State Fill:** `#D9A700`
- **Foreground Text / Icon on Accent:** `#09090B` (obsidian primary ink — required for WCAG AAA contrast on `#F6BE00`)
- **Light-Mode Hairline Focus / Subtle Border on White:** `#B48400` (when drawn over `#FFFFFF`, `#B48400` maintains `≥ 3.1:1` UI contrast, whereas `#F6BE00` on `#FFFFFF` is `1.71:1`)
- **Dark-Mode Focus Ring / Live Progress Accent:** `#F6BE00` (`~11.5:1` contrast against `#09090B`)
- **Subtle Status Surface Tint (Live indicator pill only):** `rgba(246, 190, 0, 0.14)` (Light) / `rgba(246, 190, 0, 0.16)` (Dark)

### Contrast & Design Rationale
- **WCAG 2.1 AAA Primary Button Contrast:** `#09090B` label text on `#F6BE00` solid fill achieves **~11.52:1** contrast (`#09090B` on pressed `#D9A700` achieves **~9.8:1**), surpassing WCAG AA (`4.5:1`) and AAA (`7:1`) cleanly across both Light (`#FFFFFF` canvas) and Dark (`#09090B` canvas) themes. White `#FFFFFF` text on `#F6BE00` is strictly forbidden (`1.71:1`).
- **Aesthetic Fit:** Warm Sovereign Gold (`#F6BE00`) over crisp zinc/obsidian monochrome conveys hardware-grade industrial precision and unmistakable tactile clarity without generic neon blue/purple AI aesthetics.
- **Strict Usage Boundary:** Reserved exclusively for Primary CTA buttons (`Get Started`, `Convert Now`, `Merge PDFs`, `Download`), selected interactive highlights, and live active processing stage cues. Never applied to category icons, static card backgrounds, or decorative elements.

---

## 2. Final Grayscale & Semantic Palette Tokens

### Light Theme
| Role | Hex | Usage Notes |
| :--- | :--- | :--- |
| Main Background (`bg.primary`) | `#FFFFFF` | Primary screen canvas & primary modals |
| Secondary Background (`bg.secondary`) | `#F8F8F8` | Card surfaces, input wells, grouped sections |
| Tertiary Background (`bg.tertiary`) | `#F1F1F1` | Pressed card feedback, subtle chips, icon containers |
| Surface (`surface.card`) | `#FFFFFF` | Elevated sheet / active segment surface |
| Border (`border.subtle`) | `#E4E4E7` | 1px card hairlines & list dividers |
| Primary Text (`text.primary`) | `#09090B` | Headings, body copy, active tab icon/label |
| Secondary Text (`text.secondary`) | `#52525B` | Descriptions, metadata, subtitles (~7.5:1 on `#FFFFFF`) |
| Muted Text (`text.muted`) | `#A1A1AA` | Disabled labels, placeholders, inactive hints |

### Dark Theme
| Role | Hex | Usage Notes |
| :--- | :--- | :--- |
| Main Background (`bg.primary`) | `#09090B` | Deep charcoal canvas |
| Primary Surface (`surface.primary`) | `#18181B` | Standard cards, tab bar, bottom sheets |
| Secondary Surface (`surface.secondary`) | `#202024` | Grouped secondary panels, input wells |
| Elevated Surface (`surface.elevated`) | `#27272A` | Pressed surfaces, active segment pills, icon wells |
| Border (`border.subtle`) | `#303036` | 1px hairline definition across elevated zinc surfaces |
| Primary Text (`text.primary`) | `#FAFAFA` | Headings, body copy, active tab icon/label |
| Secondary Text (`text.secondary`) | `#A1A1AA` | Descriptions, metadata, inactive tab labels |
| Muted Text (`text.muted`) | `#71717A` | Disabled states, placeholders |

### Semantic Tokens (Status Badges & Validation Only)
- **Success:** `#16A34A` (Light) / `#22C55E` (Dark)
- **Warning:** `#D97706` (Light) / `#F59E0B` (Dark)
- **Error / Destructive:** `#DC2626` (Light) / `#EF4444` (Dark)

---

## 3. Reconciled Architectural & API Contract Decisions

1. **Brand Alignment (`Convera`):**
   - Earlier draft docs (`01`–`10`) referenced *"The Converted"* (`theconverted.com`). Per project instructions and active repository naming (`D:\Convera\convera-app`, `D:\Convera-backend`), all mobile copy, branding, tagline (*"Every File. One Place."*), welcome headline (*"Everything You Need. One Place."*), and package metadata use **Convera**.
2. **Route Root Directory (`src/app/`):**
   - Preserve the existing Expo SDK 58 starter route root **`src/app/`** (aligned with `AGENTS.md` and `tsconfig.json` `@/*` alias) rather than moving routes into root `app/`.
3. **Custom Bottom Tab Navigation:**
   - Replace starter `NativeTabs` (`src/components/app-tabs.tsx`) with Expo Router `<Tabs>` + custom `BottomTabBar` component (`Home`, `Tools`, `History`, `Settings`) so spacing, monochrome hairline borders, safe-area insets, typography, and active/inactive treatments match Convera's design system identically across Android and iOS.
4. **Bottom Sheet Strategy (`react-native-reanimated` 4.7.1):**
   - Rather than adding `@gorhom/bottom-sheet` blindly (which often lags major Reanimated/SDK releases), build a crisp gesture-capable `BottomSheet` primitive directly with `react-native-reanimated` (`4.7.1`) + `react-native-gesture-handler` (`~3.3.0`) + `Modal`, ensuring full theme control and zero SDK 58 peer conflicts.
5. **Exact Backend HMAC Signing Contract (`DeviceHmacGuard` & `DevicesService`):**
   - Inspecting `D:\Convera-backend\nest-backend\src\modules\devices\devices.service.ts` and `device-hmac.guard.ts` verified three critical live implementation rules:
     1. In `POST /api/v1/devices/register`, the client submits `secretHash` (`64-character hex`, e.g., `SHA256(rawDeviceSecret)`). The server encrypts and uses **that registered `secretHash` string** as the HMAC signing key (`signingKey`), NOT the unhashed pre-image. Therefore, the mobile client must sign requests using `secretHash` stored securely in `expo-secure-store`.
     2. Canonical message format: `${METHOD.toUpperCase()}\n${PATH_WITH_QUERY}\n${TIMESTAMP_MS}\n${SHA256_HEX(rawBody)}`.
     3. For `multipart/form-data` uploads (`POST /api/v1/uploads`), `DeviceHmacGuard` hashes an **empty buffer** (`SHA256("")`), allowing streaming uploads without buffering large binary files in JS.
     4. For WebSocket (`/jobs`), `JobsGateway` verifies `{ deviceId, timestamp, signature }` with `method = 'WS'`, `path = '/jobs'`, and `rawBody = Buffer.alloc(0)`.
6. **Live Backend Endpoints Coverage Check:**
   - Verified every mobile workflow maps cleanly to existing NestJS endpoints with **zero missing backend endpoints**:
     - Tools catalog: `GET /api/v1/tools`
     - Device identity: `POST /api/v1/devices/register`, `GET /api/v1/devices/me`
     - Uploads: `POST /api/v1/uploads`
     - Jobs: `POST /api/v1/jobs`, `GET /api/v1/jobs`, `GET /api/v1/jobs/:jobId`, `GET /api/v1/jobs/:jobId/download`, `POST /api/v1/jobs/:jobId/cancel`, `POST /api/v1/jobs/:jobId/retry`, `DELETE /api/v1/jobs/:jobId`
     - Real-time: Socket.IO `/jobs` (`job:subscribe`, `job:unsubscribe`, `job:stage`, `job:completed`, `job:failed`, `job:cancelled`)
   - Note on **History** filtering & **Clear History**: `GET /api/v1/jobs` supports `limit`, `cursor`, and `status` filtering; search filtering (`filename`/`toolId`) and local cache clearing operate on the fetched + locally cached list, and individual deletion calls `DELETE /api/v1/jobs/:jobId`.
   - Note on **`protect-pdf` Retry**: Backend rejects `POST /api/v1/jobs/:id/retry` for `protect-pdf` (`400`) because passwords are never persisted; mobile UI must prompt the user to re-enter the password when retrying a failed `protect-pdf` job.
