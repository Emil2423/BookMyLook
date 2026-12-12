# BookMyLook Mobile App — Design Specification

- **Date:** 2026-12-12
- **Project:** BookMyLook — Multi-Salon Reservation & Management Platform (Cross-Platform Mobile Client)
- **Repository:** `https://github.com/Emil2423/BookMyLook` (mobile app at repository root, authored under `Emil2423`)
- **Primary References:** `MOBILE_PROMPT.md`, `BookMyLook_SRS_v2.0.pdf`, `booking_pm.drawio`
- **Project Size:** Full project (4 role-based portals, 22 SRS FRs, 20-table TypeScript & mock contract, TDD >= 75% coverage, 7 feature-branch PRs + CI/EAS)

---

## 1. Intent & Why

BookMyLook streamlines grooming and beauty reservations across multiple salons (men's barbershops, women's salons, and unisex beauty spas) in a single cross-platform Android & iOS mobile app. It is being built for a 1-day rapid delivery in parallel with a teammate implementing the Python / Django + Django REST Framework (DRF) + PostgreSQL 15+ backend.

Because the backend is being developed concurrently, the mobile app must:
1. Run completely end-to-end on Day 1 against realistic seeded Baku salon data using an in-memory mock adapter (`EXPO_PUBLIC_USE_MOCK_API=true`), exercising the same Axios client, interceptors, serializers, `409 Conflict` slot locking UX, and 2-hour cancellation rules as production.
2. Switch cleanly to the live Django backend by setting `EXPO_PUBLIC_USE_MOCK_API=false` and `EXPO_PUBLIC_API_URL`, with zero UI, hook, or endpoint code changes.
3. Satisfy all 22 SRS Functional Requirements (`FR-01`–`FR-22`), mobile Non-Functional Requirements (`NFR-05`, `NFR-07`, `NFR-08`, `NFR-09`), strict TDD (`>= 75%` coverage), and professional GitHub workflow standards (SRS Issues, feature branches, Pull Requests, Conventional Commits, GitHub Actions CI).

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Complete, role-guarded mobile experience for **Customer**, **Staff**, **Salon Owner**, and **System Admin**.
- Customer booking completed in **<= 4 steps** from salon search to Pay-at-Salon digital voucher (`NFR-05`, `FR-05`–`FR-08`).
- Material Design 3 UI (`react-native-paper`) supporting **Light and Dark** themes and distinct visual badges for `MEN`, `WOMEN`, and `UNISEX` / `ALL` (`NFR-05`).
- Full **English (`en.json`)** and natural **Azerbaijani (`az.json`)** localization with 100% automated key parity and OS dynamic font scaling (`NFR-09`).
- Strict **Red -> Green -> Refactor** TDD workflow with `>= 75%` test coverage across `src/store`, `src/api`, `src/utils`, and core feature hooks/screens.
- Clean GitHub workflow in `Emil2423/BookMyLook`: 6 SRS-mapped Issues, 7 feature branches merged via PRs, Conventional Commits, GitHub Actions CI, and EAS configuration (`eas.json`, `app.json`).

### Non-Goals
- Online payment gateways (Stripe, PayPal, Apple Pay, Google Pay, card tokenization).
- Django / PostgreSQL backend implementation (owned by teammate in a separate repository).
- Future-scope SRS Appendix items (AR hairstyle/beard preview, loyalty points, dynamic surge pricing).
- Bare React Native ejecting (`android/` and `ios/` directories are not committed; Expo Managed Workflow + EAS Build only).

### Anti-Goals (Failure Conditions Even If App Compiles)
- Rendering or storing any credit card, CVV, IBAN, or bank credential fields anywhere (`FR-08`, `NFR-08` violation).
- Bypassing Axios in mock mode so that JWT headers, `401` refresh retries, or query-param serialization break when connecting to live Django.
- Pushing everything in one giant commit directly to `main`, or committing `.env`, `node_modules/`, `.expo/`, or keystores.
- Hardcoded untranslated UI copy or mismatched keys between `en.json` and `az.json`.
- Requesting background location or requesting foreground location on app launch instead of on explicit user action (`NFR-08`).

---

## 3. Constraints

- **Target Platforms (`NFR-07`):** Android 8.0 (API 26) through Android 15 (API 35) and iOS 13.4+, responsive from 5" phones to 10" tablets.
- **Framework & Stack (Fixed):** React Native + Expo Managed Workflow (TypeScript strict mode), Expo Router, React Native Paper (MD3), TanStack Query (`@tanstack/react-query`), Zustand, Axios, `expo-secure-store`, `@react-native-async-storage/async-storage`, `react-hook-form` + `zod` (`@hookform/resolvers/zod`), `expo-location`, `react-native-maps`, `expo-image-picker`, `expo-notifications`, `i18next` + `react-i18next`, `react-native-gifted-charts`, Jest + `jest-expo` + `@testing-library/react-native`, ESLint + Prettier.
- **Privacy (`NFR-08`):** Store only essential user info (`full_name`, `email`, `phone`) and JWT tokens (`expo-secure-store`); request foreground location only when sorting/viewing nearby salons; zero payment card fields.
- **Accessibility (`NFR-09`):** Respect OS dynamic font scaling (never disable `allowFontScaling` globally); provide accessible labels on icon buttons and badges.
- **Local & CI Toolchain:** Local Windows dev environment has Node `v26.4.0` with PowerShell script execution policy blocking `npm.ps1` — use `npm.cmd` / `npx.cmd` in local commands. GitHub Actions CI runs on `ubuntu-latest` with Node 22 LTS.
- **Git Identity & Auth:** All commits authored by `Emil2423 <ememmedhuseynov@gmail.com>`; all GitHub CLI operations run under active account `Emil2423`.

---

## 4. Approaches Considered & Selected

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **1. Axios Adapter-Level Mock Router + Feature-Sliced Modules + `react-native-gifted-charts`** | Single Axios client (`src/api/client.ts`) with Bearer & `401` refresh interceptors; `EXPO_PUBLIC_USE_MOCK_API=true` swaps only the Axios `adapter` to an in-memory URL router + seeded Baku store. Thin Expo Router screens in `src/app/` delegate to testable modules in `src/features/*`. Charts built with `react-native-gifted-charts` (`react-native-svg`). | ~200 lines upfront for the mock URL router, but guarantees 100% parity with live Django interceptors, query serializers, and error codes (`401`/`409`/`400`), and avoids Skia/MSW native/Jest issues in Expo Managed Workflow. | **Selected by user** |
| **2. Separate `Live*` / `Mock*` Service Classes + `victory-native`** | Per-domain interface with separate live Axios and in-memory mock implementations; Skia-based `victory-native` charts. | Mock mode bypasses Axios interceptors and query serialization; `victory-native` requires `@shopify/react-native-skia`, raising Expo Go and Jest mock risk for a 1-day build. | Rejected |
| **3. MSW Network Interception + Screen-Colocated Logic** | Intercept XHR/fetch via MSW and place UI + logic directly in Expo Router route files. | MSW in React Native requires fragile polyfills (`react-native-url-polyfill`, custom Metro config) prone to breaking on newer Expo SDKs / Node 26; colocated route screens hurt unit testing and reuse. | Rejected |

---

## 5. System Architecture & Exact Contracts

### 5.1 Folder Structure (Repository Root)
```text
/
├── .env.example
├── .gitignore
├── .github/workflows/ci.yml
├── app.json
├── eas.json
├── package.json
├── tsconfig.json
├── jest.config.js
├── jest.setup.ts
├── eslint.config.js (or .eslintrc.js)
├── .prettierrc
├── README.md
├── docs/superpowers/specs/
├── docs/superpowers/plans/
└── src/
    ├── app/                      # Expo Router file-based screens (thin wrappers)
    │   ├── _layout.tsx           # Providers (Query, Paper MD3, SafeArea) + Auth/Role Gate
    │   ├── index.tsx             # Role redirect dispatcher
    │   ├── (auth)/
    │   │   ├── _layout.tsx
    │   │   ├── login.tsx
    │   │   └── register.tsx
    │   ├── (customer)/
    │   │   ├── _layout.tsx       # 4 Bottom Tabs: explore, bookings, favorites, profile
    │   │   ├── explore.tsx
    │   │   ├── bookings.tsx
    │   │   ├── favorites.tsx
    │   │   ├── profile.tsx
    │   │   ├── notifications.tsx
    │   │   ├── salon/[id].tsx
    │   │   ├── booking/[salonId].tsx
    │   │   └── voucher/[appointmentId].tsx
    │   ├── (staff)/
    │   │   ├── _layout.tsx       # 4 Tabs: schedule, availability, portfolio, profile + hidden notifications
    │   │   ├── schedule.tsx
    │   │   ├── availability.tsx
    │   │   ├── portfolio.tsx
    │   │   ├── profile.tsx
    │   │   └── notifications.tsx # Shared inbox (SRS FR-19: Customer & Staff alerts)
    │   ├── (owner)/
    │   │   ├── _layout.tsx       # 5 Tabs: overview, calendar, services, staff, analytics + hidden salon-form/notifications
    │   │   ├── overview.tsx
    │   │   ├── calendar.tsx
    │   │   ├── services.tsx
    │   │   ├── staff.tsx
    │   │   ├── analytics.tsx
    │   │   ├── salon-form.tsx    # Onboarding / edit salon + operating hours + photos
    │   │   └── notifications.tsx # Optional owner alerts inbox (shared component)
    │   └── (admin)/
    │       ├── _layout.tsx       # 4 Tabs: approvals, moderation, categories, audit-logs
    │       ├── approvals.tsx
    │       ├── moderation.tsx
    │       ├── categories.tsx
    │       └── audit-logs.tsx
    ├── api/
    │   ├── client.ts             # Axios instance, Bearer + single-flight 401 refresh, mock toggle
    │   ├── errors.ts             # ApiError normalization (DRF detail / field errors / status)
    │   ├── unwrap.ts             # unwrapList<T>() supporting DRF pagination & plain arrays
    │   ├── auth.ts
    │   ├── salons.ts
    │   ├── appointments.ts
    │   ├── favorites.ts
    │   ├── reviews.ts
    │   ├── notifications.ts
    │   ├── staff.ts
    │   ├── owner.ts
    │   ├── admin.ts
    │   └── mock/
    │       ├── seed.ts           # Deterministic Baku seed data (relative dates)
    │       ├── db.ts             # Resettable in-memory store across all 20 tables
    │       ├── slots.ts          # Slot availability & collision engine
    │       └── adapter.ts        # AxiosAdapter URL router matching all REST endpoints
    ├── components/               # Reusable MD3 UI components & RoleGuard
    ├── features/                 # Domain hooks, Zod schemas, screen components & modals
    │   ├── auth/
    │   ├── salons/
    │   ├── booking/
    │   ├── staff/
    │   ├── owner/
    │   ├── admin/
    │   └── notifications/
    ├── hooks/                    # Shared hooks (useLocation, usePushRegistration, useAppTheme)
    ├── i18n/
    │   ├── index.ts
    │   ├── en.json
    │   └── az.json
    ├── store/
    │   ├── authStore.ts
    │   ├── bookingDraftStore.ts
    │   └── preferencesStore.ts
    ├── theme/
    │   ├── tokens.ts             # Brand, gender badge, and status color tokens
    │   └── paperTheme.ts         # MD3LightTheme & MD3DarkTheme extensions
    ├── types/
    │   ├── enums.ts              # All 10 union enums
    │   └── models.ts             # 1:1 DTO interfaces for all 20 DB tables + API payloads
    └── utils/
        ├── role.ts               # normalizeRole + roleHomeRoute
        ├── booking.ts            # Totals calculation + 2-hour cutoff check
        ├── format.ts             # AZN currency, date/time, distance formatting
        ├── maps.ts               # Haversine distance + Apple/Google Maps deep-link
        └── queryParams.ts        # Salon discovery query param serializer
```

*Note on Expo Router with `src/app/`:* Expo Router automatically supports `src/app/` out of the box when `app/` is not present at the root, keeping all TypeScript source cleanly under `src/` as specified in `MOBILE_PROMPT.md` Section 1.

### 5.2 TypeScript Domain Contracts (1:1 with `booking_pm.drawio`)

**Enums (`src/types/enums.ts`):**
- `UserRole`: `"CUSTOMER" | "STAFF" | "OWNER" | "ADMIN"`
- `GenderType`: `"MEN" | "WOMEN" | "UNISEX"`
- `GenderApplicability`: `"MEN" | "WOMEN" | "ALL"`
- `SalonStatus`: `"PENDING" | "APPROVED" | "REJECTED" | "CHANGES_REQUESTED" | "SUSPENDED"`
- `AppointmentStatus`: `"PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "NO_SHOW"`
- `PaymentMethod`: `"CASH" | "CARD_AT_POS"`
- `PaymentStatus`: `"UNPAID" | "PAID"`
- `TimeOffType`: `"BREAK" | "LUNCH" | "VACATION" | "DAY_OFF"`
- `NotificationType`: `"BOOKING_CONFIRMED" | "REMINDER" | "CANCELLED" | "STATUS_CHANGED"`
- `DevicePlatform`: `"ANDROID" | "IOS"`

**Core DTOs (`src/types/models.ts`, matching all 20 PostgreSQL tables):**
- `User`: `id`, `full_name`, `email`, `phone`, `role: UserRole`, `is_active`, `created_at`, `last_login`, plus optional `staff_profile?: StaffProfile | null` returned on `/auth/me/` & `/auth/login/` for `STAFF` users
- `DeviceToken`: `id`, `user_id`, `expo_push_token`, `platform: DevicePlatform`, `created_at`
- `Salon`: `id`, `owner_id`, `reviewed_by`, `name`, `description`, `gender_type`, `address`, `city`, `latitude`, `longitude`, `phone`, `email`, `tax_id`, `registration_certificate_url`, `cover_photo_url`, `status`, `admin_note`, `reviewed_at`, `avg_rating`, `created_at`, plus optional `invite_code?: string` (visible to Salon Owner & Admin) and computed/nested response fields (`distance_km`, `min_price`, `review_count`, `is_favorite`, `operating_hours`, `photos`, `services`, `staff`)
- `SalonOperatingHour`: `id`, `salon_id`, `day_of_week` (`0 = Monday .. 6 = Sunday`), `open_time` (`"HH:mm"`), `close_time` (`"HH:mm"`), `is_closed`
- `SalonPhoto`: `id`, `salon_id`, `image_url`, `uploaded_at`
- `ServiceCategory`: `id`, `name`, `description`, `is_active`
- `Service`: `id`, `salon_id`, `category_id`, `category_name?`, `name`, `description`, `gender_applicability`, `price`, `duration_minutes`, `is_active`
- `StaffProfile`: `id`, `user_id`, `salon_id`, `full_name`, `email?`, `phone?`, `specialization`, `bio`, `avg_rating`, `is_active`, `joined_at`, `service_ids: number[]`, `portfolio_photos?: StaffPortfolioPhoto[]`, `shifts?: StaffShift[]`
- `StaffPortfolioPhoto`: `id`, `staff_id`, `image_url`, `caption`
- `StaffShift`: `id`, `staff_id`, `day_of_week`, `start_time`, `end_time`
- `StaffTimeOff`: `id`, `staff_id`, `start_datetime`, `end_datetime`, `type`, `reason`
- `Appointment`: `id`, `customer_id`, `customer_name?`, `customer_phone?`, `salon_id`, `salon_name?`, `salon_address?`, `staff_id`, `staff_name?`, `confirmation_code`, `start_datetime`, `end_datetime`, `status`, `any_staff_requested`, `total_duration_minutes`, `estimated_total_price`, `customer_note`, `cancellation_reason`, `cancelled_at`, `created_at`, `updated_at`, `services: AppointmentServiceItem[]`, `payment?: Payment`, `has_review?: boolean`
- `AppointmentServiceItem`: `id`, `appointment_id`, `service_id`, `service_name?`, `price_at_booking`, `duration_at_booking`
- `Payment`: `id`, `appointment_id`, `amount`, `method: PaymentMethod | null`, `status: PaymentStatus`, `paid_at`
- `Review`: `id`, `appointment_id`, `customer_id`, `customer_name?`, `salon_id`, `staff_id`, `staff_name?`, `rating` (1–5), `comment`, `created_at`, `photos: ReviewPhoto[]`
- `ReviewPhoto`: `id`, `review_id`, `image_url`
- `Favorite`: `customer_id`, `salon_id`, `created_at`, `salon?: Salon`
- `NotificationItem`: `id`, `user_id`, `appointment_id`, `type`, `title`, `body`, `is_read`, `sent_at`
- `AuditLog`: `id`, `actor_id`, `actor_name?`, `action`, `target_type`, `target_id`, `details: Record<string, unknown>`, `created_at`
- `TimeSlot`: `start_datetime`, `end_datetime`, `start_time` (`"HH:mm"`), `end_time` (`"HH:mm"`), `available_staff_ids: number[]`, `available: boolean`
- `OwnerAnalytics`: `period: "daily" | "monthly"`, `total_revenue`, `paid_revenue`, `unpaid_revenue`, `total_appointments`, `status_breakdown: Record<AppointmentStatus, number>`, `revenue_series: Array<{ label: string; revenue: number; appointments: number }>`, `peak_hours: Array<{ hour: string; count: number }>`, `top_staff: Array<{ staff_id: number; full_name: string; completed_count: number; revenue: number; avg_rating: number }>`

### 5.3 REST Endpoint Map & Serializer Conventions
All endpoints prefix with `EXPO_PUBLIC_API_URL` (default `http://localhost:8000/api`) and keep Django trailing slashes:
- **Auth & Devices:** `POST /auth/register/`, `POST /auth/login/`, `POST /auth/refresh/`, `GET/PATCH /auth/me/`, `POST /auth/device-tokens/`, `DELETE /auth/device-tokens/` (passes `{ expo_push_token }` in body/params).
- **Discovery & Customer:** `GET /categories/`, `GET /salons/` (`search`, `city`, `gender_type`, `category_id`, `min_rating`, `min_price`, `max_price`, `lat`, `lng`, `radius_km`), `GET /salons/{id}/`, `GET /salons/{id}/slots/?date=YYYY-MM-DD&service_ids=1,2&staff_id=`, `GET/POST /favorites/`, `DELETE /favorites/{salon_id}/`, `GET/POST /appointments/`, `GET /appointments/{id}/voucher/`, `POST /appointments/{id}/reschedule/`, `POST /appointments/{id}/cancel/` (accepts `{ cancellation_reason? }`; authorized for booking Customer subject to 2-hour cutoff, assigned Staff, or Salon Owner with no 2-hour cutoff for Staff/Owner), `POST /reviews/` (`multipart/form-data` when photos attached, JSON otherwise), `GET /salons/{id}/reviews/`, `GET /notifications/`, `PATCH /notifications/{id}/read/`, `POST /notifications/read-all/`.
- **Staff:** `GET /staff/schedule/?from=&to=`, `POST /staff/join-salon/` (`{ invite_code, specialization?, bio? } -> StaffProfile`), `PATCH /staff/appointments/{id}/status/`, `PATCH /staff/appointments/{id}/payment/`, `GET/POST /staff/shifts/`, `PATCH/DELETE /staff/shifts/{id}/`, `GET/POST /staff/time-off/`, `DELETE /staff/time-off/{id}/`, `GET/POST /staff/portfolio-photos/`, `DELETE /staff/portfolio-photos/{id}/`.
- **Owner:** `GET/POST /owner/salons/`, `PATCH /owner/salons/{id}/`, `PUT /owner/salons/{id}/operating-hours/`, `POST /owner/salons/{id}/photos/`, `DELETE /owner/salons/{id}/photos/{photo_id}/`, `POST /owner/salons/{id}/invite-code/` (generates/rotates `invite_code`), `GET/POST /owner/salons/{id}/services/`, `PATCH/DELETE /owner/salons/{id}/services/{service_id}/`, `GET/POST /owner/salons/{id}/staff/`, `PATCH/DELETE /owner/salons/{id}/staff/{staff_id}/`, `GET/POST /owner/salons/{id}/staff/{staff_id}/shifts/`, `DELETE /owner/salons/{id}/staff/{staff_id}/shifts/{shift_id}/`, `GET/POST /owner/salons/{id}/staff/{staff_id}/time-off/`, `DELETE /owner/salons/{id}/staff/{staff_id}/time-off/{time_off_id}/`, `GET /owner/salons/{id}/appointments/?staff_id=&status=`, `PATCH /owner/salons/{id}/appointments/{appointment_id}/status/` (`{ status, reason? }`), `PATCH /owner/salons/{id}/appointments/{appointment_id}/payment/` (`{ method: "CASH" | "CARD_AT_POS", status: "PAID" }`), `GET /owner/salons/{id}/analytics/?period=daily|monthly`.
- **Admin:** `GET /admin/salons/?status=PENDING`, `PATCH /admin/salons/{id}/review/`, `GET /admin/users/`, `PATCH /admin/users/{id}/moderate/`, `GET /admin/audit-logs/`, `GET/POST /admin/categories/`, `PATCH/DELETE /admin/categories/{id}/`.

### 5.4 Role-Based UX & Key Workflows
- **Auth & Role Routing (`FR-01`, `FR-02`):**
  - Unauthenticated users redirect to `/(auth)/login`.
  - Authenticated users redirect by normalized role: `CUSTOMER -> /(customer)/explore`, `STAFF -> /(staff)/schedule`, `OWNER -> /(owner)/overview`, `ADMIN -> /(admin)/approvals`.
  - Login includes `__DEV__`-only 1-tap demo quick-fill buttons for all 4 Baku accounts (`customer@bookmylook.az`, `staff@bookmylook.az`, `owner@bookmylook.az`, `admin@bookmylook.az`, password `Password123!`).
  - Register allows selecting `CUSTOMER`, `OWNER`, or `STAFF` (never `ADMIN`).
- **Customer <= 4-Step Booking Flow (`FR-03`–`FR-08`, `NFR-05`):**
  - **Step 1 (Salon & Services):** Open salon from Explore -> toggle 1+ services with live sticky bar showing `estimated_total_price` (`AZN`) and `total_duration_minutes`.
  - **Step 2 (Stylist):** Pick a qualified stylist (filtered to staff able to perform the selected services) or toggle **"Any Available Specialist"** (`any_staff_requested = true`).
  - **Step 3 (Date & Live Slot):** Select date -> fetch `GET /api/salons/{id}/slots/` -> pick open time slot. If confirm returns `409 Conflict`, display a clear localized alert and automatically refetch slots (`queryClient.invalidateQueries`).
  - **Step 4 (Review & Digital Voucher):** Review summary + optional `customer_note` -> Submit (`POST /api/appointments/`) -> immediately locks the chosen slot (preventing `409 Conflict` double-booking) and creates the appointment in **`PENDING`** status awaiting manual salon/staff confirmation. Navigate to **Digital Pay-at-Salon Voucher** showing `confirmation_code`, **`PENDING — Awaiting Confirmation`** (or `CONFIRMED` once approved) status badge, itemized `appointment_services`, total price, and `UNPAID` Pay-at-Salon badge (zero card fields).
- **Customer History, 2-Hour Cutoff & Verified Reviews (`FR-09`, `FR-10`, `FR-18`, `FR-19`):**
  - Bookings screen tabs: `Upcoming` (`PENDING`, `CONFIRMED`, `IN_PROGRESS`), `Completed` (`COMPLETED`), `Cancelled` (`CANCELLED`, `NO_SHOW`).
  - Cancel / Reschedule disabled with clear localized 2-hour policy message when `< 2 hours` remain before `start_datetime`, plus graceful handling if backend returns `400`.
  - "Leave Review" CTA appears **only** when `status === "COMPLETED"` and `!has_review`. Modal supports 1–5 star rating, comment, and multi-photo upload (`expo-image-picker`).
  - Favorites list with optimistic heart toggle; Notifications Inbox with unread count badge, tap-to-read, and "Mark all read"; Profile with Light/Dark theme toggle, EN/AZ language switcher, and Logout (deletes device token best-effort + clears secure store).
- **Staff Portal (`FR-11`–`FR-13`, `FR-19`, `FR-08`):**
  - Daily/Weekly schedule timeline showing customer name, phone, `customer_note`, itemized services, total price, and payment badge, with a header Notifications bell linking to `(staff)/notifications` (`FR-19`).
  - One-tap manual confirmation & status lifecycle actions: **Confirm** (`PENDING -> CONFIRMED`) or **Decline / Cancel** (`PENDING` / `CONFIRMED -> CANCELLED` with optional reason), **Start** (`CONFIRMED -> IN_PROGRESS`), **Complete** (`IN_PROGRESS -> COMPLETED`), **No-Show** (`CONFIRMED` / `IN_PROGRESS -> NO_SHOW`), plus **Settle Payment** modal (`CASH` or `CARD_AT_POS`), invalidating schedule/owner/customer/analytics caches.
  - Shifts editor (weekly working hours) + Time-Off creator/deleter (`BREAK`, `LUNCH`, `VACATION`, `DAY_OFF`) + Portfolio photo upload/delete.
  - If `staff_profile === null` (unlinked self-registered `STAFF` user), render a **"Pending Salon Assignment"** screen with a Zod-validated **Enter Salon Invite Code** form (plus optional `specialization`/`bio`) submitting `POST /api/staff/join-salon/` and a Refresh Status button; on success it refreshes `/auth/me/` and unlocks the Staff portal.
- **Salon Owner Portal (`FR-14`–`FR-17`):**
  - Overview shows approval status badge (`PENDING`/`APPROVED`/`REJECTED`/`CHANGES_REQUESTED`/`SUSPENDED`), prominent `admin_note` banner when present, quick salon selector (if multiple), empty-state "Register Your Salon" CTA when 0 salons exist, and Onboarding/Edit flow (`tax_id`, `gender_type`, address + GPS coordinates, registration certificate upload, cover + gallery photos, 7-day `salon_operating_hours`).
  - Calendar lists salon-wide appointments filterable by staff and status, showing payment status **plus full appointment controls**: **Confirm / Decline** `PENDING` bookings, **Cancel** upcoming bookings, advance status (`IN_PROGRESS` / `COMPLETED` / `NO_SHOW`), and **Settle Payment** (`CASH` / `CARD_AT_POS`) — invalidating owner calendar, staff schedule, customer appointments, and analytics caches.
  - Services CRUD (Zod-validated positive price & duration in 5-min increments >= 10 min, category, `MEN`/`WOMEN`/`ALL`, active toggle) and Staff Roster CRUD: displays the salon's **Invite Code** with one-tap Copy & Regenerate controls (`POST /owner/salons/{id}/invite-code/`), plus add/edit/remove staff, bind `service_ids`, and manage shifts & time-off.
  - Analytics with `daily` / `monthly` toggle, revenue KPI cards, appointment volume by status, peak-hours bar chart (`react-native-gifted-charts`), and top-performing staff leaderboard.
- **Admin Portal (`FR-20`–`FR-22`):**
  - Approvals queue (`PENDING` default + status filter) with registration certificate image preview and **Approve / Reject / Request Changes** actions; Zod enforces a non-empty `admin_note` on `REJECTED` and `CHANGES_REQUESTED`.
  - Moderation directory for Users (`is_active` toggle + reason) and Salons (`SUSPENDED` / `APPROVED` toggle + reason).
  - Global `service_categories` CRUD and chronological `audit_logs` feed.

### 5.4.1 SRS Functional Requirements & GitHub Issue Traceability (`BookMyLook_SRS_v2.0.pdf`)

| Issue | FR Range | SRS Requirements Covered | Owning Branch |
|---|---|---|---|
| `#1` | `FR-01`–`FR-02` | `FR-01` User registration (`email`/`phone`/`password`/`role`); `FR-02` JWT RBAC (`ROLE_CUSTOMER`, `ROLE_STAFF`, `ROLE_OWNER`, `ROLE_ADMIN`) & route guards | `feat/auth-role-routing` |
| `#2` | `FR-03`–`FR-05` | `FR-03` Multi-salon search, map/distance & filters; `FR-04` Salon profile, hours, catalog, portfolios, reviews; `FR-05` Specific stylist or "Any Available Specialist" | `feat/customer-discovery-booking` |
| `#3` | `FR-06`–`FR-10` | `FR-06` Real-time slot generation; `FR-07` Transactional booking & `409` handling; `FR-08` Pay-at-Salon digital voucher; `FR-09` >= 2h cancel/reschedule; `FR-10` Customer booking history | `feat/customer-discovery-booking` & `feat/customer-history-reviews` |
| `#4` | `FR-11`–`FR-13` | `FR-11` Staff daily/weekly schedule; `FR-12` Staff status updates (`In-Progress`/`Completed`/`No-Show`) + payment settlement; `FR-13` Staff shifts & time-off breaks | `feat/staff-owner-portals` |
| `#5` | `FR-14`–`FR-17` | `FR-14` Salon registration & onboarding (`tax_id`, cert, address); `FR-15` Service CRUD (`MEN`/`WOMEN`/`ALL`); `FR-16` Staff roster & `service_ids` CRUD; `FR-17` Owner analytics & charts | `feat/staff-owner-portals` |
| `#6` | `FR-18`–`FR-22` | `FR-18` Post-`COMPLETED` 1–5 star review + photos; `FR-19` Push/in-app notifications (Customer & Staff); `FR-20` Admin salon approvals; `FR-21` User/salon moderation & audit logs; `FR-22` Global category CRUD | `feat/customer-history-reviews` & `feat/admin-notifications` |

### 5.5 Mock API Adapter (`src/api/mock/`)
- Activated strictly via `EXPO_PUBLIC_USE_MOCK_API=true` as the Axios instance's custom `adapter`.
- Seeded with the 4 demo Baku accounts (`Password123!`), additional stylists, 4 `APPROVED` Baku salons (`MEN`, `WOMEN`, `UNISEX` across Nizami, Ganjlik, Port Baku, Yasamal) with deterministic `invite_code` values (e.g., `BML-NIZAMI-101`), 1 `PENDING` salon with sample registration certificate, 6 global categories, services, shifts, time-off, appointments (including a `PENDING` appointment awaiting confirmation, a `CONFIRMED` appointment > 2h upcoming, a `CONFIRMED` appointment < 2h upcoming, an unreviewed `COMPLETED`, a reviewed `COMPLETED`, and a `CANCELLED` appointment), reviews with photos, favorites, notifications, and audit logs.
- Enforces:
  - JWT auth checks & refresh token rotation (`401` on expired token -> triggers Axios refresh interceptor).
  - Dynamic slot generation honoring salon hours, staff shifts, time-off, cumulative service duration, and existing active bookings (`PENDING`, `CONFIRMED`, `IN_PROGRESS`).
  - `POST /appointments/` creates new reservations in `PENDING` status while locking the slot to return `409 Conflict` when double-booking an occupied slot.
  - `POST /staff/join-salon/` links an authenticated unlinked `STAFF` user to the matching salon by `invite_code` (returning `404`/`400` on invalid code), and `POST /owner/salons/{id}/invite-code/` generates/rotates the salon's invite code.
  - `400 Bad Request` when a customer cancels/reschedules within 2 hours of `start_datetime` (Staff/Owner cancellations bypass the 2-hour cutoff).
  - `400 Bad Request` if Admin rejects/requests changes without `admin_note`.
  - Automatic audit log entries on Admin moderation/approval actions and in-app notifications on booking creation, confirmation, decline/cancellation, and status transitions.

### 5.6 Design Calls Made (Not Specified Directly by User)
The following decisions are documented here for review and can be adjusted before planning:
1. **Brand Theme Tokens:** BookMyLook MD3 Light & Dark palette uses Warm Plum (`#6B2D5C` primary) + Soft Gold (`#C88A3B` secondary) with distinct high-contrast gender badges (`MEN` Navy `#1E4E79`, `WOMEN` Berry `#B03A6B`, `UNISEX`/`ALL` Jade `#1B7A6E`).
2. **Currency & Weekday Convention:** Display prices in `AZN` (`₼`) for Baku salons; `day_of_week` follows Python/Django `0 = Monday .. 6 = Sunday`.
3. **DRF Response Resilience:** `unwrapList<T>()` accepts both DRF paginated `{ count, results }` and plain `T[]` responses; login accepts `{ access, refresh, user }` or falls back to `GET /api/auth/me/`.
4. **Expo Go / Push / Maps Fallbacks:** On Android Expo Go (where remote FCM push tokens are unsupported), `usePushRegistration` gracefully falls back to local scheduled reminders + in-app inbox; `SalonMapView` wraps `react-native-maps` with a safe fallback + Apple/Google Maps deep-link when native map tiles aren't configured.
5. **Single-Flight `401` Refresh:** Concurrent `401` responses share one in-flight `POST /api/auth/refresh/` promise so rotating refresh tokens don't race and invalidate the session.
6. **App Identifiers:** `scheme: "bookmylook"`, `android.package: "az.bookmylook.app"`, `ios.bundleIdentifier: "az.bookmylook.app"`.
7. **Canonical REST Request/Multipart Payload Contract (Shared with Django Teammate):**
   - Since the Django `/api/schema/` OpenAPI docs are not yet frozen, the exact payloads below serve as our canonical mobile contract and will also be documented in `README.md` (and `docs/api-contract.md`) for the backend teammate to mirror 1:1:
   - **Auth & Device:** `POST /auth/login/` sends `{ email, password }`; `POST /auth/register/` sends `{ full_name, email, phone, password, role }` and handles both `{ access, refresh, user }` auto-login and user-only responses (falling back to login); `GET /auth/me/` includes optional `staff_profile?: StaffProfile | null`; `DELETE /auth/device-tokens/` sends `{ expo_push_token }` in both `data` and `params`.
   - **Booking & Voucher:** `POST /appointments/` sends `{ salon_id, service_ids, staff_id: number | null, any_staff_requested, start_datetime, customer_note? }` and creates the booking in `PENDING` status; `POST /appointments/{id}/reschedule/` sends `{ start_datetime, staff_id?: number | null, any_staff_requested?: boolean }` and returns the updated `Appointment`; `GET /appointments/{id}/voucher/` returns JSON (`Appointment` + itemized `services` + `payment` + salon info).
   - **Multipart File Fields:** `POST/PATCH /owner/salons/` sends `multipart/form-data` (`registration_certificate`, `cover_photo`) when files are attached (JSON otherwise); `POST /owner/salons/{id}/photos/` sends `image`; `POST /staff/portfolio-photos/` sends `image` + optional `caption`; `POST /reviews/` sends `multipart/form-data` with `photos` when images are attached (JSON otherwise).
   - **Operating Hours, Staff & Admin Actions:** `PUT /owner/salons/{id}/operating-hours/` sends `{ operating_hours: [...] }`; `POST /staff/join-salon/` handles invite-code staff onboarding (user-chosen Option B) while `POST /owner/salons/{id}/staff/` remains available for Owner staff roster edits and `service_ids` bindings; `PATCH /admin/salons/{id}/review/` handles all salon status transitions (`APPROVED`, `REJECTED`, `CHANGES_REQUESTED`, `SUSPENDED`) with `{ status, admin_note? }`; `PATCH /admin/users/{id}/moderate/` sends `{ is_active, reason? }`.
8. **Owner Onboarding & Status Gating:** An Owner with 0 salons lands on `(owner)/overview` with a prominent "Register Your Salon" empty-state CTA to `(owner)/salon-form` (no forced navigation trap). Mandatory onboarding fields are `name`, `gender_type`, `address`, `city`, `phone`, `email`, `tax_id`, and `registration_certificate` (GPS defaults to Baku center / current location picker). While `PENDING`, `CHANGES_REQUESTED`, or `REJECTED`, `Services`, `Staff`, and `Operating Hours` remain editable so owners can resolve `admin_note` feedback or prepare before approval; re-saving `salon-form` from `CHANGES_REQUESTED` / `REJECTED` resets mock status to `PENDING`. While `SUSPENDED`, display a prominent suspension banner and lock operational mutations.
9. **Client Form Rules (`NFR-02`, `FR-09`, `FR-18`):** Passwords require minimum 8 characters on client registration; phone input validates 7–20 characters (`+994` friendly, matching `VARCHAR(20)`); no client-side cap on reschedule count beyond the 2-hour cutoff rule; reviews are once per `COMPLETED` appointment with no edit/delete flow per SRS.
10. **7-Branch PR Cadence (Matching Section 7):**
   - `chore/expo-setup-theme-i18n` (Setup, MD3 theme, EN/AZ i18n, types, base Axios + mock seed)
   - `feat/auth-role-routing` (Closes Issue #1: `FR-01–FR-02`)
   - `feat/customer-discovery-booking` (Closes Issue #2 & #3: `FR-03–FR-08`)
   - `feat/customer-history-reviews` (Closes Issue #3/#6: `FR-09–FR-10`, `FR-18`)
   - `feat/staff-owner-portals` (Closes Issue #4 & #5: `FR-11–FR-17`)
   - `feat/admin-notifications` (Closes Issue #6: `FR-19–FR-22`)
   - `chore/ci-eas` (GitHub Actions CI, `eas.json`, `app.json` permissions, full `README.md`)

---

## 6. Verification & TDD Strategy

- Every module follows **Red -> Green -> Refactor** with atomic Conventional Commits (`test(...)` before `feat(...)`).
- Required Jest coverage: `>= 75%` across `src/store`, `src/api`, `src/utils`, and core feature hooks/screens.
- Automated suites pin:
  1. Role normalization (`ROLE_OWNER` -> `OWNER`), route-group guards, and `401` refresh retry + logout on failure.
  2. Salon discovery query param serialization (text, gender, category, rating, min/max price, GPS `lat`/`lng`/`radius_km`).
  3. 4-step booking math (multi-service price & duration sum), `"Any Available Specialist"`, `409 Conflict` slot refetch, new bookings created in `PENDING` status rendering the pending Digital Voucher (`confirmation_code`, zero card inputs).
  4. 2-hour cancel/reschedule cutoff guard + Review CTA gated strictly to unreviewed `COMPLETED` appointments.
  5. Staff and Owner manual confirmation (`PENDING -> CONFIRMED`), decline/cancel, status progression (`IN_PROGRESS`/`COMPLETED`/`NO_SHOW`), and `CASH`/`CARD_AT_POS` settlement cache invalidation; unlinked Staff joining a salon via `invite_code`; Owner service Zod validation; Admin rejection requiring `admin_note`.
  6. 100% recursive key parity between `src/i18n/en.json` and `src/i18n/az.json`, plus Light/Dark theme switching.
- Quality gates run before every PR merge and in `.github/workflows/ci.yml`:
  - `npx tsc --noEmit`
  - `npm run lint`
  - `npm test -- --coverage --watchAll=false`

---

## 7. Left to the Builder

- Exact Expo SDK minor version pin compatible with `react-native-paper`, `expo-router`, `react-native-gifted-charts`, and `jest-expo` on Node 22/26, plus Jest `transformIgnorePatterns` and native module mocks in `jest.setup.ts`.
- Visual micro-layout (spacing, elevation, card typography, skeleton loaders) within Material Design 3 conventions.
- Relative date generation inside `src/api/mock/seed.ts` (computed from `Date.now()` so upcoming/cutoff tests remain deterministic on any date).
- Local/placeholder remote photo URLs in mock seed data (safe static placeholder images requiring no API keys).
