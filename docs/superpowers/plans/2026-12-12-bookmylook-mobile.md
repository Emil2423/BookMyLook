# BookMyLook Mobile App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete cross-platform React Native + Expo (TypeScript) mobile client for BookMyLook covering all 22 SRS functional requirements across Customer, Staff, Salon Owner, and System Admin portals with Day-1 Axios mock mode, MD3 Light/Dark themes, EN/AZ localization, >= 75% TDD test coverage, and a 7-PR GitHub workflow on `https://github.com/Emil2423/BookMyLook`.

**Architecture:** Single Axios client (`src/api/client.ts`) with Bearer JWT and single-flight `401` refresh interceptors; `EXPO_PUBLIC_USE_MOCK_API=true` swaps only the Axios `adapter` to a stateful in-memory Baku mock router (`src/api/mock/`) implementing all 20 schema tables and business rules. Thin Expo Router route files under `src/app/` delegate to feature modules in `src/features/*`, Zustand stores (`authStore`, `bookingDraftStore`, `preferencesStore`), TanStack Query hooks, and React Native Paper MD3 components.

**Tech Stack:** React Native, Expo (Managed Workflow, TypeScript strict), Expo Router, React Native Paper (MD3), TanStack Query, Zustand, Axios, `expo-secure-store`, `@react-native-async-storage/async-storage`, `react-hook-form`, `zod`, `@hookform/resolvers/zod`, `expo-location`, `react-native-maps`, `expo-image-picker`, `expo-notifications`, `i18next`, `react-i18next`, `react-native-gifted-charts`, `react-native-svg`, Jest, `jest-expo`, `@testing-library/react-native`, ESLint, Prettier, GitHub Actions, EAS.

**Spec:** `docs/superpowers/specs/2026-12-12-bookmylook-mobile-design.md`

## Global Constraints

- **Repository & Authoring:** Mobile app lives at repository root of `https://github.com/Emil2423/BookMyLook`; all commits authored by `Emil2423 <ememmedhuseynov@gmail.com>` and all `gh` CLI calls run as active user `Emil2423`.
- **Windows Toolchain:** PowerShell blocks `npm.ps1` locally; run `npm.cmd` and `npx.cmd` locally (CI uses standard `npm`/`npx` on `ubuntu-latest` Node 22 LTS).
- **Pay-at-Salon Only (`FR-08`, `NFR-08`):** Zero online payment SDKs (no Stripe/PayPal/card SDKs) and zero credit card / CVV / IBAN input fields anywhere in `src/`.
- **Platforms & Accessibility (`NFR-07`, `NFR-09`):** Android 8.0+ (API 26–35) & iOS 13.4+; never disable `allowFontScaling` globally; 100% recursive key parity between `src/i18n/en.json` and `src/i18n/az.json`; zero hardcoded user-facing strings.
- **Location Privacy (`NFR-08`):** Foreground location permission requested ONLY on explicit user action ("Use My Location" / nearby map), never on app startup; no background location.
- **Manual Confirmation & Owner Controls:** New bookings (`POST /api/appointments/`) start in `PENDING` status while locking the slot (`409 Conflict` on collision); both Staff (`(staff)/schedule`) and Salon Owner (`(owner)/calendar`) can Confirm (`PENDING -> CONFIRMED`), Decline/Cancel, advance (`IN_PROGRESS`, `COMPLETED`, `NO_SHOW`), and settle payment (`CASH`, `CARD_AT_POS`).
- **Staff Invite Code Onboarding:** Unlinked `STAFF` users (`staff_profile === null`) join a salon via `POST /api/staff/join-salon/` using the salon's `invite_code` (displayed with Copy/Regenerate in `(owner)/staff`).
- **TDD & Coverage Gate:** Red -> Green -> Refactor with atomic Conventional Commits (`test(...)` before `feat(...)`); `npx.cmd tsc --noEmit`, `npm.cmd run lint`, and `npm.cmd test -- --coverage --watchAll=false` (>= 75% across `src/store`, `src/api`, `src/utils`, core feature hooks/screens) must pass before every PR merge.
- **Repo Hygiene:** Never commit `.env`, `node_modules/`, `.expo/`, `dist/`, `android/`, `ios/`, or keystores.

## Review Focus

1. **DRF `DecimalField` String Coercion:** Django DRF serializes `DECIMAL(10,2)` (`price`, `estimated_total_price`, `amount`, `avg_rating`) as strings (e.g. `"25.00"`) by default; `calculateBookingTotals`, `formatPrice`, and analytics aggregations must accept `number | string` via safe numeric coercion (`toNumber`) without producing `"25.0015.00"` concatenation or `NaN` — pinned in **Task 2** and **Task 14**.
2. **Concurrent `401` Single-Flight Refresh:** Multiple parallel TanStack Query requests returning `401` with an expired token must share a single `POST /api/auth/refresh/` call and replay all queued requests (or clear session once on refresh failure without infinite retry loops) — pinned in **Task 4**.
3. **2-Hour Cutoff Boundary & Role Bypass:** Customer cancel/reschedule must disable/reject at `119m59s` (`< 2h`) and allow at `120m01s` (`>= 2h`), whereas Staff and Salon Owner decline/cancel bypass the 2-hour cutoff on `PENDING` and `CONFIRMED` bookings — pinned in **Task 2**, **Task 3**, and **Task 9**.
4. **Booking Draft Invalidation on Service/Salon Change:** Switching salons or toggling services in Step 1 so the previously picked stylist is no longer qualified for all selected services must clear `selectedStaffId` and `selectedSlot` rather than submitting a mismatched booking — pinned in **Task 8**.
5. **Graceful Degradation Under Denied Permissions & Expo Go:** Declining foreground GPS (`expo-location`), declining camera/gallery (`expo-image-picker`), or running Android Expo Go (where remote push tokens throw) must surface localized non-fatal feedback and fall back cleanly (local reminders + in-app inbox; manual list/deep-link maps) without crashing — pinned in **Task 5** and **Task 6**.

---

## File Structure Overview

- **Root configs:** `.gitignore`, `.env.example`, `package.json`, `tsconfig.json`, `app.json`, `eas.json`, `babel.config.js`, `jest.config.js`, `jest.setup.ts`, `eslint.config.js`, `.prettierrc`, `.github/workflows/ci.yml`, `README.md`, `docs/api-contract.md`
- **Core layers (`src/`):**
  - `src/types/{enums,models}.ts` — 10 union enums + 20-table DTO & API payload contracts
  - `src/utils/{role,booking,format,maps,queryParams}.ts` — pure, 100%-tested business helpers
  - `src/theme/{tokens,paperTheme}.ts` — MD3 Light/Dark themes + gender/status badge tokens
  - `src/i18n/{index.ts,en.json,az.json}` — i18next config + complete EN/AZ dictionaries
  - `src/store/{preferencesStore,authStore,bookingDraftStore}.ts` — Zustand client state
  - `src/api/{client,errors,unwrap,auth,salons,appointments,favorites,reviews,notifications,staff,owner,admin}.ts` + `src/api/mock/{seed,db,slots,adapter}.ts` — Axios transport + Day-1 mock router
  - `src/hooks/{useAppTheme,useLocation,usePushRegistration}.ts` — cross-cutting device/UI hooks
  - `src/components/{RoleGuard,GenderBadge,StatusChip,StarRating,SalonCard,ServiceRow,EmptyState,ErrorBanner,ImageUploadField,NotificationsBell,SalonMapView,VoucherCard}.tsx`
  - `src/features/{auth,salons,booking,notifications,staff,owner,admin}/*` — schemas, React Query hooks, screen views, modals
  - `src/app/**` — thin Expo Router layouts & screens for `(auth)`, `(customer)`, `(staff)`, `(owner)`, `(admin)`
- **Tests (`__tests__/` mirroring `src/`):** unit, store, API/mock adapter, hook, and React Native Testing Library screen tests.

---

## PR 1 — Branch `chore/expo-setup-theme-i18n`

### Task 1: Repository Bootstrap, 6 SRS GitHub Issues & Expo Managed TypeScript Scaffold

**Files:**
- Create: `.gitignore`, `.env.example`, `package.json`, `tsconfig.json`, `app.json`, `babel.config.js`, `jest.config.js`, `jest.setup.ts`, `eslint.config.js`, `.prettierrc`
- Commit existing: `docs/superpowers/specs/2026-12-12-bookmylook-mobile-design.md`, `docs/superpowers/plans/2026-12-12-bookmylook-mobile.md` (do NOT commit `.env` or `node_modules`)

**Interfaces:**
- Produces: Runnable `npm.cmd test`, `npx.cmd tsc --noEmit`, `npm.cmd run lint`; `main` branch pushed to `https://github.com/Emil2423/BookMyLook`; 6 SRS GitHub Issues (`#1`–`#6`); feature branch `chore/expo-setup-theme-i18n`.

- [ ] **Step 1: Initialize git, link `Emil2423/BookMyLook`, and push initial `main` commit**
  - Verify `gh auth status` shows `Emil2423` active and `git config user.name` is `Emil2423`.
  - Run `git init -b main`, add remote `origin https://github.com/Emil2423/BookMyLook.git`.
  - Write clean Expo `.gitignore` (ignoring `node_modules/`, `.expo/`, `dist/`, `web-build/`, `coverage/`, `.env`, `.env.local`, `android/`, `ios/`, `*.jks`, `*.p8`, `*.p12`, `*.key`, `*.mobileprovision`) and `.env.example` (`EXPO_PUBLIC_API_URL=http://localhost:8000/api` and `EXPO_PUBLIC_USE_MOCK_API=true`).
  - Commit `.gitignore`, `.env.example`, `docs/superpowers/specs/2026-12-12-bookmylook-mobile-design.md`, and `docs/superpowers/plans/2026-12-12-bookmylook-mobile.md` with `chore: initialize repository with design spec and implementation plan`, and `git push -u origin main`.

- [ ] **Step 2: Create labels (`mobile`, `tdd`, `high-priority`) and 6 SRS GitHub Issues on `Emil2423/BookMyLook`**
  - Create labels with `gh label create` (ignore if existing).
  - Create Issues `#1`–`#6` via `gh issue create -R Emil2423/BookMyLook` mapped 1:1 to Spec Section 5.4.1 (`FR-01–FR-02`, `FR-03–FR-05`, `FR-06–FR-10`, `FR-11–FR-13`, `FR-14–FR-17`, `FR-18–FR-22`). Record the exact issue numbers.

- [ ] **Step 3: Branch `chore/expo-setup-theme-i18n` and install Expo Managed dependencies**
  - Run `git checkout -b chore/expo-setup-theme-i18n`.
  - Create `package.json` with `"main": "expo-router/entry"` and scripts (`start`, `android`, `ios`, `lint`, `typecheck`, `test`, `test:coverage`).
  - Install SDK-aligned Expo packages via `npx.cmd expo install` (`expo`, `expo-router`, `expo-status-bar`, `expo-constants`, `expo-linking`, `expo-secure-store`, `expo-location`, `expo-image-picker`, `expo-notifications`, `expo-clipboard`, `@react-native-async-storage/async-storage`, `react-native-maps`, `react-native-safe-area-context`, `react-native-screens`, `react-native-svg`, `react-native-gesture-handler`, `@expo/vector-icons`, `jest-expo`) and npm packages via `npm.cmd install` (`react-native-paper`, `@tanstack/react-query`, `zustand`, `axios`, `react-hook-form`, `zod`, `@hookform/resolvers`, `i18next`, `react-i18next`, `react-native-gifted-charts`) plus dev deps (`typescript`, `@types/react`, `jest`, `@testing-library/react-native`, `eslint`, `eslint-config-expo`, `prettier`).
  - Configure `tsconfig.json` (`strict: true`, `@/*` -> `src/*`), `app.json` (`name: "BookMyLook"`, `slug: "bookmylook"`, `scheme: "bookmylook"`, `android.package: "az.bookmylook.app"`, `ios.bundleIdentifier: "az.bookmylook.app"`, plugins for `expo-router`, `expo-secure-store`, `expo-location`, `expo-image-picker`, `expo-notifications`), `babel.config.js`, `jest.config.js` (with `preset: "jest-expo"`, `setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"]`, `moduleNameMapper` for `@/`, `coverageThreshold` >= 75% on `src/store/**`, `src/api/**`, `src/utils/**`), `jest.setup.ts` (mocks for `expo-secure-store`, AsyncStorage, `expo-location`, `expo-image-picker`, `expo-notifications`, `react-native-maps`, `expo-clipboard`, `react-native-gifted-charts`), `eslint.config.js`, `.prettierrc`.

- [ ] **Step 4: Verify baseline toolchain**
  - Write a tiny smoke test `__tests__/setup.smoke.test.ts` verifying Jest + TypeScript paths work.
  - Run `npx.cmd tsc --noEmit`, `npm.cmd run lint`, and `npm.cmd test -- --watchAll=false`.
  - Expected: All 3 commands exit 0.

- [ ] **Step 5: Commit scaffold**
  - `git add .` (verify `git status` excludes `.env`, `node_modules/`, `.expo/`), commit `chore(setup): configure Expo Router, MD3, TypeScript, Jest, and ESLint`.

---

### Task 2: Domain Types, Pure Utils, MD3 Theme, Preferences Store & EN/AZ Localization

**Files:**
- Create: `src/types/enums.ts`, `src/types/models.ts`, `src/utils/role.ts`, `src/utils/booking.ts`, `src/utils/format.ts`, `src/utils/maps.ts`, `src/utils/queryParams.ts`, `src/theme/tokens.ts`, `src/theme/paperTheme.ts`, `src/store/preferencesStore.ts`, `src/i18n/index.ts`, `src/i18n/en.json`, `src/i18n/az.json`, `src/hooks/useAppTheme.ts`
- Test: `__tests__/utils/utils.test.ts`, `__tests__/i18n/parity.test.ts`, `__tests__/theme/theme.test.tsx`

**Interfaces:**
- Produces:
  - All 10 enums from Spec §5.2 (`UserRole`, `GenderType`, `GenderApplicability`, `SalonStatus`, `AppointmentStatus`, `PaymentMethod`, `PaymentStatus`, `TimeOffType`, `NotificationType`, `DevicePlatform`) and all 20-table DTOs + `TimeSlot` + `OwnerAnalytics` + request payload types (`RegisterPayload`, `LoginPayload`, `CreateAppointmentPayload`, `ReschedulePayload`, `JoinSalonPayload`, `ReviewPayload`, `SalonFilterParams`).
  - `normalizeRole(raw: string): UserRole`, `roleHomeRoute(role: UserRole): string`.
  - `toNumber(value: number | string | null | undefined): number`, `calculateBookingTotals(services: Pick<Service, "price" | "duration_minutes">[]): { estimatedTotalPrice: number; totalDurationMinutes: number }`, `canModifyAppointment(startDatetime: string, now?: Date, cutoffHours?: number): boolean`.
  - `formatPrice(amount: number | string): string` (`"25.00 ₼"`), `formatDateTime(iso: string, locale: "en" | "az"): string`, `formatDuration(minutes: number, t): string`, `formatDistanceKm(km: number): string`.
  - `haversineKm(lat1, lng1, lat2, lng2): number`, `buildMapsUrl(lat, lng, label): string`, `openExternalMaps(lat, lng, label): Promise<void>`.
  - `serializeSalonFilters(filters: SalonFilterParams): Record<string, string | number>`.
  - `lightTheme`, `darkTheme`, `genderBadgeColors`, `statusBadgeColors`, `usePreferencesStore` (`themeMode`, `locale`, `hydrated`, `setThemeMode`, `setLocale`, `hydrate`), `useAppTheme()`.

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/utils/utils.test.ts`:
    - `normalizeRole("ROLE_OWNER") === "OWNER"`, `normalizeRole("ROLE_CUSTOMER") === "CUSTOMER"`, `normalizeRole("staff") === "STAFF"`, invalid throws/defaults clearly.
    - `calculateBookingTotals([{ price: "25.00", duration_minutes: 30 }, { price: 15.5, duration_minutes: 20 }])` returns `{ estimatedTotalPrice: 40.5, totalDurationMinutes: 50 }` (Review Focus #1: DRF string decimals!).
    - `canModifyAppointment` returns `false` at `now + 119m59s` and `true` at `now + 120m01s` (Review Focus #3).
    - `serializeSalonFilters` maps `search`, `city`, `gender_type`, `category_id`, `min_rating`, `min_price`, `max_price`, `lat`, `lng`, `radius_km` accurately and omits empty/undefined/"ALL" values.
    - `haversineKm` between Nizami (`40.3777, 49.8519`) and Ganjlik (`40.4003, 49.8506`) is ~2.5 km; `formatPrice("30.00") === "30.00 ₼"`.
  - `__tests__/i18n/parity.test.ts`:
    - Recursively extracts all dot-separated leaf keys from `src/i18n/en.json` and `src/i18n/az.json`; asserts identical sorted key arrays AND zero empty string values in either file.
  - `__tests__/theme/theme.test.tsx`:
    - Toggles `usePreferencesStore.getState().setThemeMode("dark")` -> `darkTheme.dark === true`, then `"light"` -> `lightTheme.dark === false`; asserts distinct colors for `MEN`, `WOMEN`, and `UNISEX` / `ALL` tokens.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/utils/utils.test.ts __tests__/i18n/parity.test.ts __tests__/theme/theme.test.tsx --watchAll=false`
  - Expected: FAIL (modules do not exist yet).

- [ ] **Step 3: Implement types, utils, theme, preferences store, and complete EN/AZ dictionaries**
  - Define exact interfaces in `src/types/enums.ts` and `src/types/models.ts` matching Spec §5.2 (`User.staff_profile`, `Salon.invite_code`, `Payment.method`, etc.).
  - Implement pure helpers in `src/utils/*` using `toNumber` for DRF decimal resilience.
  - Implement `src/theme/tokens.ts` (Plum `#6B2D5C`, Gold `#C88A3B`, Navy `#1E4E79`, Berry `#B03A6B`, Jade `#1B7A6E`, status tokens) & `src/theme/paperTheme.ts` (`MD3LightTheme` / `MD3DarkTheme` extensions).
  - Implement `src/store/preferencesStore.ts` persisted via `@react-native-async-storage/async-storage` and synced to `i18next.changeLanguage(locale)`.
  - Author complete, natural English (`en.json`) and Azerbaijani (`az.json`) keys covering every screen, tab, enum (`UserRole`, `GenderType`, `GenderApplicability`, `SalonStatus`, `AppointmentStatus`, `PaymentMethod`, `PaymentStatus`, `TimeOffType`, `NotificationType`), button, empty state, modal, and Zod validation error.

- [ ] **Step 4: Verify tests, types, and lint pass**
  - Run: `npm.cmd test -- __tests__/utils/utils.test.ts __tests__/i18n/parity.test.ts __tests__/theme/theme.test.tsx --watchAll=false` and `npx.cmd tsc --noEmit`.
  - Expected: All PASS.

- [ ] **Step 5: Atomic TDD commits**
  - Commit `test(core): add tests for utils, i18n EN/AZ parity, and MD3 theme switching` and `feat(core): add domain types, utils, MD3 Light/Dark theme, and EN/AZ i18n`.

---

### Task 3: Axios Client, Error/Pagination Normalizers, Stateful Baku Mock Adapter & Typed API Modules

**Files:**
- Create: `src/api/errors.ts`, `src/api/unwrap.ts`, `src/api/client.ts`, `src/api/mock/seed.ts`, `src/api/mock/db.ts`, `src/api/mock/slots.ts`, `src/api/mock/adapter.ts`, `src/api/auth.ts`, `src/api/salons.ts`, `src/api/appointments.ts`, `src/api/favorites.ts`, `src/api/reviews.ts`, `src/api/notifications.ts`, `src/api/staff.ts`, `src/api/owner.ts`, `src/api/admin.ts`
- Test: `__tests__/api/mockAdapter.test.ts`, `__tests__/api/unwrapAndErrors.test.ts`

**Interfaces:**
- Consumes: `src/types/{enums,models}.ts`, `src/utils/{role,booking,maps,queryParams}.ts`.
- Produces:
  - `apiClient` (Axios instance configured from `EXPO_PUBLIC_API_URL` and switching `adapter` to `mockAdapter` when `EXPO_PUBLIC_USE_MOCK_API === "true"`).
  - `unwrapList<T>(data: T[] | PaginatedResponse<T>): T[]`, `normalizeApiError(err: unknown): ApiError`.
  - `resetMockDb()` for deterministic tests; `mockAdapter: AxiosAdapter` implementing every endpoint in Spec §5.3.
  - Typed modules: `authApi`, `salonsApi`, `appointmentsApi`, `favoritesApi`, `reviewsApi`, `notificationsApi`, `staffApi`, `ownerApi`, `adminApi`.

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/api/unwrapAndErrors.test.ts`:
    - `unwrapList` handles both `{ count: 2, next: null, previous: null, results: [a, b] }` and `[a, b]`.
    - `normalizeApiError` parses DRF `{ detail }`, field errors `{ price: ["Must be positive"] }`, and Axios `409` / `400` / `401` errors cleanly.
  - `__tests__/api/mockAdapter.test.ts`:
    - Login with `customer@bookmylook.az` / `Password123!` returns `{ access, refresh, user }` with `role: "CUSTOMER"`.
    - `salonsApi.list({ gender_type: "MEN" })` returns only approved `MEN` salons (never `PENDING` salon).
    - `appointmentsApi.create(...)` creates appointment with `status: "PENDING"` and `confirmation_code`; submitting the exact same stylist & `start_datetime` a second time throws `ApiError` with `status: 409`.
    - Customer `appointmentsApi.cancel` on an appointment `< 2h` away throws `status: 400`; Staff/Owner cancel on that same appointment succeeds (Review Focus #3).
    - Unlinked Staff calling `staffApi.joinSalon({ invite_code: "BML-NIZAMI-101" })` links `staff_profile` to salon 1; invalid code throws `404`/`400`.
    - Owner calling `ownerApi.updateAppointmentStatus(salonId, apptId, { status: "CONFIRMED" })` transitions `PENDING -> CONFIRMED` and emits a customer notification.
    - Admin calling `adminApi.reviewSalon(pendingId, { status: "REJECTED", admin_note: "" })` fails with `400`; passing non-empty `admin_note` succeeds and writes an `audit_logs` record.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/api/ --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement Axios client, mock engine (`seed`, `db`, `slots`, `adapter`), and all 9 typed API modules**
  - `seed.ts` uses `Date.now()` relative offsets: 4 Baku demo accounts (`customer@bookmylook.az`, `staff@bookmylook.az`, `owner@bookmylook.az`, `admin@bookmylook.az`, password `Password123!`) + extra stylists; 4 approved salons (`MEN`, `WOMEN`, `UNISEX` in Nizami, Ganjlik, Port Baku, Yasamal) each with `invite_code` + 1 `PENDING` salon with sample registration certificate; 6 categories; services; shifts; time-off; 6 seed appointments (`PENDING`, `CONFIRMED` > 2h, `CONFIRMED` < 2h, `COMPLETED` unreviewed, `COMPLETED` reviewed, `CANCELLED`); reviews with photos; favorites; notifications; audit logs.
  - `slots.ts` generates 30-min start slots respecting `salon_operating_hours`, `staff_shifts`, `staff_time_off`, cumulative duration, and active bookings (`PENDING`, `CONFIRMED`, `IN_PROGRESS`), populating `available_staff_ids`.
  - `adapter.ts` routes every endpoint in Spec §5.3 through exact URL & HTTP method matching, enforcing auth bearer checks, `401` on expired/invalid tokens, `409` double-booking lock, 2-hour customer cutoff, invite-code join/rotate, `multipart/form-data` extraction, owner analytics computation (`daily` / `monthly`), notifications emission, and audit logging.
  - `client.ts` exposes `configureAuthHooks(...)` so Task 4 plugs in `authStore` without circular imports.

- [ ] **Step 4: Verify all tests, types, and lint pass**
  - Run: `npx.cmd tsc --noEmit && npm.cmd run lint && npm.cmd test -- --coverage --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Commit, push PR #1 (`chore/expo-setup-theme-i18n`), and merge to `main`**
  - Commit `test(api): add tests for mock adapter, 409 lock, 2h cutoff, and invite join` and `feat(api): implement Axios client, typed endpoints, and Baku mock adapter`.
  - `git push -u origin chore/expo-setup-theme-i18n`, open PR via `gh pr create`, and merge via `gh pr merge --merge --delete-branch`. Pull `main`.

---

## PR 2 — Branch `feat/auth-role-routing` (`Closes #1`)

### Task 4: Auth Store (`expo-secure-store`), Single-Flight `401` Refresh Interceptor & Role Guards

**Files:**
- Create: `src/store/authStore.ts`, `src/components/RoleGuard.tsx`, `src/app/_layout.tsx`, `src/app/index.tsx`
- Modify: `src/api/client.ts` (wire single-flight `401` refresh queue + `authStore` hooks)
- Test: `__tests__/store/authStore.test.ts`, `__tests__/api/refreshInterceptor.test.ts`, `__tests__/components/RoleGuard.test.tsx`

**Interfaces:**
- Consumes: `authApi`, `apiClient`, `normalizeRole`, `roleHomeRoute`, `useAppTheme`, `usePreferencesStore`.
- Produces:
  - `useAuthStore` (`user`, `role`, `accessToken`, `refreshToken`, `isAuthenticated`, `isHydrated`, `setSession`, `updateTokens`, `refreshUser`, `clearSession`, `hydrate`).
  - `RoleGuard` (`allowedRoles: UserRole[]`, redirects unauthenticated users to `/(auth)/login` and mismatched roles to `roleHomeRoute(role)`).

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/store/authStore.test.ts`: `setSession` normalizes `"ROLE_OWNER"` to `"OWNER"` and persists tokens to `expo-secure-store`; `clearSession` wipes both state and secure store; `hydrate` restores session and fetches `/auth/me/` if needed.
  - `__tests__/api/refreshInterceptor.test.ts`:
    - Triggers 3 concurrent requests receiving `401`; asserts `POST /api/auth/refresh/` is called **exactly once** (Review Focus #2), `updateTokens` updates the access token, and all 3 requests retry and succeed.
    - When `POST /api/auth/refresh/` itself fails (`401`), asserts `clearSession()` is called and no infinite retry loop occurs.
  - `__tests__/components/RoleGuard.test.tsx`:
    - Unauthenticated user redirects to `/(auth)/login`.
    - `STAFF` user attempting to view `allowedRoles={["OWNER"]}` redirects to `/(staff)/schedule`.
    - `OWNER` user renders children cleanly.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/store/authStore.test.ts __tests__/api/refreshInterceptor.test.ts __tests__/components/RoleGuard.test.tsx --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement `authStore.ts`, single-flight `401` interceptor in `client.ts`, `RoleGuard.tsx`, and root `_layout.tsx` / `index.tsx`**
  - In `client.ts`, maintain `let refreshPromise: Promise<string> | null = null` and a `_retry` guard on Axios request config so concurrent `401`s await the same refresh call and fail cleanly if refresh fails.
  - Root `src/app/_layout.tsx` wraps `<SafeAreaProvider>`, `<QueryClientProvider>`, `<PaperProvider theme={theme}>`, hydrates preferences + auth, and runs `usePushRegistration()`.

- [ ] **Step 4: Verify tests pass**
  - Run: `npm.cmd test -- __tests__/store/authStore.test.ts __tests__/api/refreshInterceptor.test.ts __tests__/components/RoleGuard.test.tsx --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Atomic commits**
  - `test(auth): add failing tests for auth store, 401 refresh queue, and role guard`
  - `feat(auth): implement secure auth store, single-flight refresh, and role routing`

---

### Task 5: Login, Register Screens & Push Notification Token Lifecycle

**Files:**
- Create: `src/features/auth/schemas.ts`, `src/features/auth/useAuthMutations.ts`, `src/features/auth/LoginScreen.tsx`, `src/features/auth/RegisterScreen.tsx`, `src/hooks/usePushRegistration.ts`, `src/app/(auth)/_layout.tsx`, `src/app/(auth)/login.tsx`, `src/app/(auth)/register.tsx`
- Test: `__tests__/features/auth/AuthScreens.test.tsx`, `__tests__/hooks/usePushRegistration.test.ts`

**Interfaces:**
- Consumes: `authApi`, `useAuthStore`, `roleHomeRoute`.
- Produces: `loginSchema`, `registerSchema`, `useLoginMutation`, `useRegisterMutation`, `useLogout`, `usePushRegistration()`.

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/features/auth/AuthScreens.test.tsx`:
    - Login renders email/password inputs + 4 `__DEV__` quick-fill buttons (`Customer`, `Staff`, `Owner`, `Admin`); tapping Owner quick-fill + Submit calls `authApi.login`, sets role `OWNER`, and navigates to `/(owner)/overview`.
    - Register validates required `full_name`, valid `email`, `phone` (7–20 chars), `password` (>= 8 chars), and allows only `CUSTOMER | OWNER | STAFF` (never `ADMIN`).
  - `__tests__/hooks/usePushRegistration.test.ts`:
    - Registers Expo push token via `POST /api/auth/device-tokens/` (`ANDROID` / `IOS`) on authenticated mount.
    - When `getExpoPushTokenAsync` throws (Android Expo Go limitation, Review Focus #5), degrades cleanly without unhandled rejection and falls back to local reminder helper.
    - `useLogout` calls `DELETE /api/auth/device-tokens/` best-effort and clears session even if network delete fails.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/features/auth/ __tests__/hooks/usePushRegistration.test.ts --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement Auth schemas, hooks, screens, and `usePushRegistration`**
  - Register handles both `{ access, refresh, user }` auto-login and user-only response (calling `authApi.login` fallback).
  - Login includes clean MD3 Paper surface, language/theme quick toggle, and `__DEV__` demo fill chips.

- [ ] **Step 4: Run full PR #2 checks**
  - Run: `npx.cmd tsc --noEmit && npm.cmd run lint && npm.cmd test -- --coverage --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Commit, push PR #2 (`feat/auth-role-routing`, `Closes #1`), and merge to `main`**

---

## PR 3 — Branch `feat/customer-discovery-booking` (`Closes #2`)

### Task 6: Shared MD3 UI Kit, `useLocation` (On-Demand GPS) & `SalonMapView`

**Files:**
- Create: `src/hooks/useLocation.ts`, `src/components/GenderBadge.tsx`, `src/components/StatusChip.tsx`, `src/components/StarRating.tsx`, `src/components/SalonCard.tsx`, `src/components/ServiceRow.tsx`, `src/components/EmptyState.tsx`, `src/components/ErrorBanner.tsx`, `src/components/ImageUploadField.tsx`, `src/components/NotificationsBell.tsx`, `src/components/SalonMapView.tsx`, `src/components/VoucherCard.tsx`
- Test: `__tests__/hooks/useLocation.test.ts`, `__tests__/components/SharedComponents.test.tsx`

**Interfaces:**
- Consumes: `src/theme/tokens.ts`, `src/utils/{format,maps}.ts`, `expo-location`, `expo-image-picker`, `react-native-maps`.
- Produces: Reusable MD3 UI components + `useLocation()` (`coords`, `loading`, `error`, `requestLocation()` — NEVER auto-requests on mount!).

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/hooks/useLocation.test.ts`:
    - Mounting `useLocation()` does NOT call `Location.requestForegroundPermissionsAsync` (`NFR-08`).
    - Calling `requestLocation()` requests foreground permission; when granted returns `{ lat, lng }`; when denied sets localized permission-denied error without crashing (Review Focus #5).
  - `__tests__/components/SharedComponents.test.tsx`:
    - `GenderBadge` renders distinct accessible badges for `MEN`, `WOMEN`, `UNISEX`, `ALL`.
    - `VoucherCard` displays `confirmation_code`, `PENDING` / `CONFIRMED` status badge, itemized services, total price, and `UNPAID` Pay-at-Salon badge, and renders ZERO credit card / CVV inputs.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/hooks/useLocation.test.ts __tests__/components/SharedComponents.test.tsx --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement `useLocation` and all shared MD3 components**
  - `ImageUploadField` wraps `expo-image-picker` with graceful permission-denied alert (Review Focus #5).
  - `SalonMapView` wraps `react-native-maps` (`MapView` + `Marker`) with a clean try/fallback list + "Open in Maps" button using `openExternalMaps`.

- [ ] **Step 4: Verify tests pass**
  - Run: `npm.cmd test -- __tests__/hooks/useLocation.test.ts __tests__/components/SharedComponents.test.tsx --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Atomic commits**

---

### Task 7: Customer Explore (Search, Filters, GPS, List/Map) & Salon Profile

**Files:**
- Create: `src/features/salons/useSalons.ts`, `src/features/salons/FilterSheet.tsx`, `src/features/salons/ExploreScreen.tsx`, `src/features/salons/SalonProfileScreen.tsx`, `src/features/salons/StaffPortfolioModal.tsx`, `src/app/(customer)/_layout.tsx`, `src/app/(customer)/explore.tsx`, `src/app/(customer)/salon/[id].tsx`
- Test: `__tests__/features/salons/ExploreScreen.test.tsx`, `__tests__/features/salons/SalonProfileScreen.test.tsx`

**Interfaces:**
- Consumes: `salonsApi`, `favoritesApi`, `reviewsApi`, `useLocation`, `RoleGuard`, `SalonCard`, `SalonMapView`, `ServiceRow`, `GenderBadge`, `NotificationsBell`.
- Produces: `useSalonsQuery`, `useCategoriesQuery`, `useSalonDetailQuery`, `useSalonReviewsQuery`, `useToggleFavoriteMutation`, Explore & Salon Profile screens.

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/features/salons/ExploreScreen.test.tsx`:
    - Renders search bar, gender chips (`All`, `Men`, `Women`, `Unisex`), category chips, Filter button, `Use My Location`, and List/Map toggle.
    - Selecting `MEN` chip + entering search query invokes `GET /api/salons/` with serialized params `{ gender_type: "MEN", search: "..." }` and filters rendered salons.
    - Tapping List/Map toggle switches to `SalonMapView`.
  - `__tests__/features/salons/SalonProfileScreen.test.tsx`:
    - Renders cover/gallery photos, address + "Open in Maps" button, 7-day operating hours, categorized services with `MEN`/`WOMEN`/`ALL` badges, staff cards opening portfolio modal, and customer reviews with photos.
    - Selecting 2 services displays sticky booking CTA with live price + duration sum and navigates to `/(customer)/booking/[salonId]`.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/features/salons/ --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement Customer Tabs layout (`RoleGuard` for `CUSTOMER`), Explore, FilterSheet, Salon Profile & StaffPortfolioModal**
  - Include optimistic favorite heart toggle in `useToggleFavoriteMutation` (rolling back on error).

- [ ] **Step 4: Verify tests pass**
  - Run: `npm.cmd test -- __tests__/features/salons/ --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Atomic commits**

---

### Task 8: Booking Draft Store, <= 4-Step Booking Wizard (`409` Auto-Refetch) & Digital Voucher

**Files:**
- Create: `src/store/bookingDraftStore.ts`, `src/features/booking/useBooking.ts`, `src/features/booking/BookingWizardScreen.tsx`, `src/features/booking/VoucherScreen.tsx`, `src/app/(customer)/booking/[salonId].tsx`, `src/app/(customer)/voucher/[appointmentId].tsx`
- Test: `__tests__/store/bookingDraftStore.test.ts`, `__tests__/features/booking/BookingWizard.test.tsx`

**Interfaces:**
- Consumes: `salonsApi`, `appointmentsApi`, `calculateBookingTotals`, `VoucherCard`, `ServiceRow`.
- Produces: `useBookingDraftStore` (`salonId`, `selectedServices`, `selectedStaffId`, `anyStaffRequested`, `selectedDate`, `selectedSlot`, `customerNote`, `setSalon`, `toggleService`, `selectStaff`, `setAnyStaff`, `setDate`, `setSlot`, `setNote`, `getTotals`, `reset`), `useSalonSlotsQuery`, `useCreateAppointmentMutation`, `useVoucherQuery`.

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/store/bookingDraftStore.test.ts`:
    - Adding 2 services computes live `estimatedTotalPrice` & `totalDurationMinutes` (including string decimal prices).
    - Switching `salonId` resets previous services, stylist, and slot.
    - Toggling a service that the selected stylist is NOT qualified for clears `selectedStaffId` and `selectedSlot` (Review Focus #4).
    - Toggling `setAnyStaff(true)` clears `selectedStaffId` and sets `anyStaffRequested = true`.
  - `__tests__/features/booking/BookingWizard.test.tsx`:
    - Walks full 4-step flow (services -> `"Any Available Specialist"` -> date & live slot -> review + note -> submit `POST /api/appointments/`): creates appointment in `PENDING` status and navigates to Voucher displaying `confirmation_code`, `PENDING` awaiting confirmation badge, itemized services, `UNPAID` Pay-at-Salon badge, and zero card inputs.
    - When `POST /api/appointments/` returns `409 Conflict`, displays clear localized conflict alert and automatically triggers slot refetch (`salonsApi.getSlots` called again).

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/store/bookingDraftStore.test.ts __tests__/features/booking/BookingWizard.test.tsx --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement `bookingDraftStore.ts`, `useBooking.ts`, `BookingWizardScreen.tsx`, and `VoucherScreen.tsx`**
  - Keep wizard visually crisp with a 4-step progress indicator (`1. Services` -> `2. Specialist` -> `3. Date & Time` -> `4. Review`) reachable in <= 4 taps from Salon Profile.

- [ ] **Step 4: Run full PR #3 checks**
  - Run: `npx.cmd tsc --noEmit && npm.cmd run lint && npm.cmd test -- --coverage --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Commit, push PR #3 (`feat/customer-discovery-booking`, `Closes #2`), and merge to `main`**

---

## PR 4 — Branch `feat/customer-history-reviews` (`Closes #3`)

### Task 9: Customer Bookings History, 2-Hour Cancel/Reschedule Guard & Verified Reviews Modal

**Files:**
- Create: `src/features/booking/BookingsHistoryScreen.tsx`, `src/features/booking/RescheduleModal.tsx`, `src/features/booking/ReviewModal.tsx`, `src/features/booking/reviewSchema.ts`, `src/app/(customer)/bookings.tsx`
- Test: `__tests__/features/booking/BookingsHistory.test.tsx`

**Interfaces:**
- Consumes: `appointmentsApi`, `reviewsApi`, `salonsApi`, `canModifyAppointment`, `StatusChip`, `StarRating`, `ImageUploadField`.
- Produces: `BookingsHistoryScreen` (`Upcoming` [`PENDING`/`CONFIRMED`/`IN_PROGRESS`], `Completed`, `Cancelled` [`CANCELLED`/`NO_SHOW`]), `RescheduleModal`, `ReviewModal`.

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/features/booking/BookingsHistory.test.tsx`:
    - `Upcoming` tab shows `PENDING` and `CONFIRMED` bookings; `Completed` shows `COMPLETED`; `Cancelled` shows `CANCELLED` & `NO_SHOW`.
    - Appointment starting in `< 2h` disables Cancel & Reschedule buttons and displays the localized 2-hour policy explanation (Review Focus #3).
    - Appointment starting in `> 2h` enables Cancel (calls `POST /api/appointments/{id}/cancel/`) and Reschedule (fetches live slots + calls `POST /api/appointments/{id}/reschedule/`).
    - `"Leave Review"` CTA renders ONLY on `COMPLETED` appointments with `has_review === false` (absent on `PENDING`, `CONFIRMED`, `CANCELLED`, and already-reviewed `COMPLETED`).
    - Submitting review modal with 5 stars, comment, and attached photo invokes `POST /api/reviews/` with `multipart/form-data` and invalidates appointments + salon reviews caches.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/features/booking/BookingsHistory.test.tsx --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement `BookingsHistoryScreen`, `RescheduleModal`, `ReviewModal`, and `(customer)/bookings.tsx`**

- [ ] **Step 4: Verify tests pass**
  - Run: `npm.cmd test -- __tests__/features/booking/BookingsHistory.test.tsx --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Atomic commits**

---

### Task 10: Favorites, Shared Notifications Inbox & Customer Profile (Theme + EN/AZ + Logout)

**Files:**
- Create: `src/features/notifications/useNotifications.ts`, `src/features/notifications/NotificationsInbox.tsx`, `src/features/salons/FavoritesScreen.tsx`, `src/features/auth/ProfileScreen.tsx`, `src/app/(customer)/favorites.tsx`, `src/app/(customer)/notifications.tsx`, `src/app/(customer)/profile.tsx`
- Test: `__tests__/features/notifications/NotificationsInbox.test.tsx`, `__tests__/features/auth/ProfileScreen.test.tsx`

**Interfaces:**
- Consumes: `favoritesApi`, `notificationsApi`, `usePreferencesStore`, `useAuthStore`, `useLogout`, `SalonCard`.
- Produces: Reusable `NotificationsInbox` (shared across Customer, Staff, and Owner), `useNotificationsQuery` + `unreadCount`, reusable `ProfileScreen` (Theme toggle, EN/AZ switcher, Profile edit, Logout).

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/features/notifications/NotificationsInbox.test.tsx`:
    - Shows unread badge count, marks a single notification read (`PATCH /api/notifications/{id}/read/`), and "Mark all read" (`POST /api/notifications/read-all/`) drops unread count to 0.
  - `__tests__/features/auth/ProfileScreen.test.tsx`:
    - Switching Light/Dark updates `usePreferencesStore.themeMode`; switching EN/AZ updates `locale` and translates visible UI copy immediately; tapping Logout invokes `useLogout`.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/features/notifications/ __tests__/features/auth/ProfileScreen.test.tsx --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement `NotificationsInbox`, `FavoritesScreen`, reusable `ProfileScreen`, and Customer routes**

- [ ] **Step 4: Run full PR #4 checks**
  - Run: `npx.cmd tsc --noEmit && npm.cmd run lint && npm.cmd test -- --coverage --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Commit, push PR #4 (`feat/customer-history-reviews`, `Closes #3`), and merge to `main`**

---

## PR 5 — Branch `feat/staff-owner-portals` (`Closes #4`, `Closes #5`)

### Task 11: Staff Portal — Invite Code Onboarding, Schedule Timeline, Manual Confirmation & Payment Settlement

**Files:**
- Create: `src/features/staff/schemas.ts`, `src/features/staff/useStaff.ts`, `src/features/staff/JoinSalonScreen.tsx`, `src/features/staff/SettlePaymentModal.tsx`, `src/features/staff/StaffScheduleScreen.tsx`, `src/app/(staff)/_layout.tsx`, `src/app/(staff)/schedule.tsx`, `src/app/(staff)/notifications.tsx`
- Test: `__tests__/features/staff/StaffPortal.test.tsx`

**Interfaces:**
- Consumes: `staffApi`, `appointmentsApi`, `useAuthStore`, `RoleGuard`, `StatusChip`, `NotificationsBell`, `NotificationsInbox`.
- Produces: `JoinSalonScreen`, `SettlePaymentModal` (reused by Owner Calendar in Task 13), `StaffScheduleScreen`, Staff TanStack Query hooks.

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/features/staff/StaffPortal.test.tsx`:
    - When `user.staff_profile === null`, renders `JoinSalonScreen` with Invite Code input; submitting invalid code shows error; submitting `"BML-NIZAMI-101"` calls `POST /api/staff/join-salon/` and refreshes user session.
    - Daily/Weekly toggle loads `GET /api/staff/schedule/?from=&to=` showing customer name, `customer_note`, itemized services, and total price.
    - On a `PENDING` appointment, tapping **Confirm** calls `PATCH /api/staff/appointments/{id}/status/` with `{ status: "CONFIRMED" }` and invalidates schedule cache; tapping **Decline** calls cancel/status with reason.
    - On a `CONFIRMED` appointment, one-tap actions advance `IN_PROGRESS` -> `COMPLETED` / `NO_SHOW`, and **Settle Payment** modal (`CASH` or `CARD_AT_POS`) calls `PATCH /api/staff/appointments/{id}/payment/` and invalidates `["staff", "schedule"]`, `["appointments"]`, and `["owner"]` queries.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/features/staff/StaffPortal.test.tsx --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement Staff schemas, hooks, `JoinSalonScreen`, reusable `SettlePaymentModal`, `StaffScheduleScreen`, and `(staff)/_layout.tsx` + `notifications.tsx`**

- [ ] **Step 4: Verify tests pass**
  - Run: `npm.cmd test -- __tests__/features/staff/StaffPortal.test.tsx --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Atomic commits**

---

### Task 12: Staff Availability (Shifts & Time-Off), Portfolio & Profile

**Files:**
- Create: `src/features/staff/AvailabilityScreen.tsx`, `src/features/staff/PortfolioScreen.tsx`, `src/app/(staff)/availability.tsx`, `src/app/(staff)/portfolio.tsx`, `src/app/(staff)/profile.tsx`
- Test: `__tests__/features/staff/StaffAvailabilityAndPortfolio.test.tsx`

**Interfaces:**
- Consumes: `staffApi`, `ImageUploadField`, `ProfileScreen`, `useStaff` hooks.
- Produces: Shifts CRUD, Time-Off (`BREAK`, `LUNCH`, `VACATION`, `DAY_OFF`) create/delete, Portfolio photo upload/delete screens.

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/features/staff/StaffAvailabilityAndPortfolio.test.tsx`:
    - Creating a weekly shift (`day_of_week: 0`, `09:00`–`18:00`) calls `POST /api/staff/shifts/` and validates `end_time > start_time`.
    - Adding a `LUNCH` time-off block calls `POST /api/staff/time-off/`; deleting removes it from list.
    - Uploading a portfolio photo sends `multipart/form-data` (`image`, `caption`) to `POST /api/staff/portfolio-photos/`.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/features/staff/StaffAvailabilityAndPortfolio.test.tsx --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement `AvailabilityScreen`, `PortfolioScreen`, and wire `(staff)/profile.tsx` to shared `ProfileScreen`**

- [ ] **Step 4: Verify tests pass**
  - Run: `npm.cmd test -- __tests__/features/staff/ --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Atomic commits**

---

### Task 13: Salon Owner Portal — Overview, Onboarding Form & Full-Control Calendar

**Files:**
- Create: `src/features/owner/schemas.ts`, `src/features/owner/useOwner.ts`, `src/features/owner/OwnerOverviewScreen.tsx`, `src/features/owner/SalonFormScreen.tsx`, `src/features/owner/OwnerCalendarScreen.tsx`, `src/app/(owner)/_layout.tsx`, `src/app/(owner)/overview.tsx`, `src/app/(owner)/salon-form.tsx`, `src/app/(owner)/calendar.tsx`, `src/app/(owner)/notifications.tsx`
- Test: `__tests__/features/owner/OwnerOverviewAndCalendar.test.tsx`

**Interfaces:**
- Consumes: `ownerApi`, `appointmentsApi`, `RoleGuard`, `StatusChip`, `SettlePaymentModal`, `ImageUploadField`, `NotificationsInbox`, `useLocation`.
- Produces: `useOwnerSalonsQuery`, `useOwnerSalonMutations`, `useOwnerCalendarQuery`, `useOwnerAppointmentMutations`, `OwnerOverviewScreen`, `SalonFormScreen`, `OwnerCalendarScreen`.

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/features/owner/OwnerOverviewAndCalendar.test.tsx`:
    - Owner with 0 salons renders empty-state `"Register Your Salon"` CTA linking to `/(owner)/salon-form`.
    - Salon with `CHANGES_REQUESTED` or `SUSPENDED` renders status badge + prominent `admin_note` banner; `SUSPENDED` locks operational mutations.
    - `SalonFormScreen` Zod schema requires `name`, `gender_type`, `address`, `city`, `phone`, `email`, `tax_id`, and `registration_certificate`, uploads cover/cert + saves 7-day `operating_hours` (`PUT /api/owner/salons/{id}/operating-hours/`), and manages gallery photos.
    - `OwnerCalendarScreen` filters by staff and status, confirms a `PENDING` appointment (`PATCH /api/owner/salons/{id}/appointments/{appointment_id}/status/`), cancels an upcoming appointment, and settles payment (`CASH` / `CARD_AT_POS` via `PATCH /api/owner/salons/{id}/appointments/{appointment_id}/payment/`) invalidating owner calendar, staff schedule, customer appointments, and analytics caches.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/features/owner/OwnerOverviewAndCalendar.test.tsx --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement Owner schemas, hooks, Overview, SalonForm, Calendar, and `(owner)/_layout.tsx`**

- [ ] **Step 4: Verify tests pass**
  - Run: `npm.cmd test -- __tests__/features/owner/OwnerOverviewAndCalendar.test.tsx --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Atomic commits**

---

### Task 14: Salon Owner Services CRUD, Staff Roster + Invite Code & Analytics Dashboard

**Files:**
- Create: `src/features/owner/OwnerServicesScreen.tsx`, `src/features/owner/OwnerStaffScreen.tsx`, `src/features/owner/OwnerAnalyticsScreen.tsx`, `src/app/(owner)/services.tsx`, `src/app/(owner)/staff.tsx`, `src/app/(owner)/analytics.tsx`
- Test: `__tests__/features/owner/OwnerManagementAndAnalytics.test.tsx`

**Interfaces:**
- Consumes: `ownerApi`, `salonsApi` (`getCategories`), `owner/schemas.ts`, `useOwner`, `react-native-gifted-charts`, `expo-clipboard`.
- Produces: `serviceFormSchema`, `OwnerServicesScreen`, `OwnerStaffScreen` (Invite Code Copy/Regenerate + Staff CRUD + `service_ids` + Staff shifts/time-off), `OwnerAnalyticsScreen`.

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/features/owner/OwnerManagementAndAnalytics.test.tsx`:
    - `serviceFormSchema` rejects `price <= 0`, `NaN`, `duration_minutes < 10`, or non-5-min increments; accepts valid `MEN`/`WOMEN`/`ALL` service and calls `POST /api/owner/salons/{id}/services/`.
    - `OwnerStaffScreen` displays the salon's `invite_code`, copies it via `expo-clipboard`, rotates it via `POST /api/owner/salons/{id}/invite-code/`, and edits a staff member's qualified `service_ids` + shifts/time-off.
    - `OwnerAnalyticsScreen` switches `daily` | `monthly` (`GET /api/owner/salons/{id}/analytics/?period=...`), formats string/number revenue totals safely (Review Focus #1), and renders KPI cards, status breakdown, peak-hours bar chart, and top-performing staff leaderboard.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/features/owner/OwnerManagementAndAnalytics.test.tsx --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement `OwnerServicesScreen`, `OwnerStaffScreen`, and `OwnerAnalyticsScreen`**
  - Include a quick header Profile/Settings modal or route shortcut in `(owner)/overview` so Owners can also toggle Light/Dark theme, EN/AZ language, and Logout cleanly.

- [ ] **Step 4: Run full PR #5 checks**
  - Run: `npx.cmd tsc --noEmit && npm.cmd run lint && npm.cmd test -- --coverage --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Commit, push PR #5 (`feat/staff-owner-portals`, `Closes #4`, `Closes #5`), and merge to `main`**

---

## PR 6 — Branch `feat/admin-notifications` (`Closes #6`)

### Task 15: System Admin Portal (Approvals, Moderation, Global Categories, Audit Logs)

**Files:**
- Create: `src/features/admin/schemas.ts`, `src/features/admin/useAdmin.ts`, `src/features/admin/ApprovalsScreen.tsx`, `src/features/admin/ModerationScreen.tsx`, `src/features/admin/CategoriesScreen.tsx`, `src/features/admin/AuditLogsScreen.tsx`, `src/app/(admin)/_layout.tsx`, `src/app/(admin)/approvals.tsx`, `src/app/(admin)/moderation.tsx`, `src/app/(admin)/categories.tsx`, `src/app/(admin)/audit-logs.tsx`
- Test: `__tests__/features/admin/AdminPortal.test.tsx`

**Interfaces:**
- Consumes: `adminApi`, `RoleGuard`, `StatusChip`, `usePreferencesStore`, `useLogout`.
- Produces: `salonReviewSchema` (Zod refinement requiring non-empty `admin_note` when status is `REJECTED` or `CHANGES_REQUESTED`), Admin hooks, and all 4 Admin tab screens + Admin Settings/Logout header control.

- [ ] **Step 1: Write failing tests (Red)**
  - `__tests__/features/admin/AdminPortal.test.tsx`:
    - `ApprovalsScreen` loads `PENDING` salons, previews registration certificate image, blocks `REJECTED` and `CHANGES_REQUESTED` submission when `admin_note` is blank (Zod error shown), and succeeds when `admin_note` is provided (`PATCH /api/admin/salons/{id}/review/`).
    - `ModerationScreen` toggles a user's `is_active` (`PATCH /api/admin/users/{id}/moderate/` with reason) and suspends/reactivates a salon (`PATCH /api/admin/salons/{id}/review/` with `SUSPENDED` / `APPROVED` + `admin_note`).
    - `CategoriesScreen` creates, edits, toggles active, and deletes global `service_categories`.
    - `AuditLogsScreen` renders chronological `audit_logs` including newly recorded moderation actions.

- [ ] **Step 2: Run tests to verify failure**
  - Run: `npm.cmd test -- __tests__/features/admin/AdminPortal.test.tsx --watchAll=false`
  - Expected: FAIL.

- [ ] **Step 3: Implement Admin schemas, hooks, and all 4 Admin screens + `(admin)/_layout.tsx` (`RoleGuard` for `ADMIN`)**

- [ ] **Step 4: Run full PR #6 checks**
  - Run: `npx.cmd tsc --noEmit && npm.cmd run lint && npm.cmd test -- --coverage --watchAll=false`
  - Expected: All PASS.

- [ ] **Step 5: Commit, push PR #6 (`feat/admin-notifications`, `Closes #6`), and merge to `main`**

---

## PR 7 — Branch `chore/ci-eas`

### Task 16: GitHub Actions CI, EAS Build Config, Canonical API Contract Doc, README & Final Verification

**Files:**
- Create: `.github/workflows/ci.yml`, `eas.json`, `docs/api-contract.md`, `README.md`
- Modify: `app.json` (verify iOS `infoPlist` + Android permission descriptions and Expo plugins), `jest.config.js` (verify coverage collection & >= 75% thresholds)
- Test: `__tests__/compliance/noPaymentCards.test.ts`

**Interfaces:**
- Produces: Green GitHub Actions workflow on push/PR to `main`, `eas.json` (`development`, `preview`, `production`), Django-teammate API contract reference (`docs/api-contract.md`), comprehensive `README.md`, and static compliance test guaranteeing zero payment card fields/SDKs (`FR-08`, `NFR-08`).

- [ ] **Step 1: Write compliance guard test (Red -> Green)**
  - `__tests__/compliance/noPaymentCards.test.ts`: scans `package.json` and `src/` to verify zero Stripe/PayPal/Braintree/Square payment SDKs and zero credit card/CVV/IBAN input fields exist anywhere in the codebase.

- [ ] **Step 2: Author `.github/workflows/ci.yml`, `eas.json`, `docs/api-contract.md`, and `README.md`**
  - `.github/workflows/ci.yml`: triggers on `push` & `pull_request` to `main`, runs on `ubuntu-latest` with Node 22 (`actions/setup-node@v4` with npm cache), executing `npm ci`, `npx tsc --noEmit`, `npm run lint`, and `npm test -- --coverage --watchAll=false`.
  - `eas.json`: defines `development` (`developmentClient: true`, `distribution: "internal"`), `preview` (`distribution: "internal"`, Android APK), and `production` (`autoIncrement: true`) build profiles.
  - `docs/api-contract.md`: documents every REST endpoint, query param, request/response JSON shape, `multipart/form-data` field name, status code (`401`/`400`/`409`), and enum value so the Django backend teammate mirrors the app 1:1.
  - `README.md`: architecture overview, folder map, Expo Go vs. EAS Dev Build notes (Android remote push notifications), switching `EXPO_PUBLIC_USE_MOCK_API=false` to live Django `/api/docs/`, running tests/coverage, and the 4 Baku demo logins (`Password123!`).

- [ ] **Step 3: Run full local verification suite**
  - Run: `npx.cmd tsc --noEmit`
  - Run: `npm.cmd run lint`
  - Run: `npm.cmd test -- --coverage --watchAll=false`
  - Expected: 0 TS errors, 0 ESLint errors, all tests passing, >= 75% coverage across `src/store`, `src/api`, `src/utils`, and core feature hooks/screens.

- [ ] **Step 4: Commit, push PR #7 (`chore/ci-eas`), wait for GitHub Actions CI green, and merge to `main`**
  - Check `gh run list -R Emil2423/BookMyLook` to confirm CI passed on the PR and on `main`.
