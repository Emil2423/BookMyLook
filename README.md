# BookMyLook Mobile App

Cross-platform React Native + Expo Router (TypeScript) mobile client for **BookMyLook — Multi-Salon Reservation & Management Platform** (Baku grooming & beauty marketplace).

## Tech Stack
- **Framework:** React Native (`0.88.2`), Expo SDK `~58`, Expo Router file-based routing (`src/app/`)
- **UI & Theme:** React Native Paper (Material Design 3 Light & Dark themes), `react-native-gifted-charts`, `react-native-maps`
- **State & Networking:** TanStack Query v5, Zustand (`authStore`, `preferencesStore`, `bookingDraftStore`, `ownerStore`), Axios with Bearer + single-flight `401` refresh interceptor
- **Validation & i18n:** React Hook Form + Zod v4, `i18next` + `react-i18next` with full **EN / AZ** parity
- **Mock API:** Axios adapter router (`src/api/mock/adapter.ts`) + realistic Baku seed dataset (`src/api/mock/seed.ts`) enabled by default via `EXPO_PUBLIC_USE_MOCK_API=true`

---

## Role Portals & Demo Credentials (`Password123!`)

| Role | Email | Key Capabilities |
|---|---|---|
| **Customer** | `customer@bookmylook.az` | Salon search/filters, interactive map + GPS distance sorting, AI-generated salon review summaries, 4-step booking wizard with live slots & `409` handling, `PENDING` digital voucher, 2h reschedule/cancel cutoff, verified reviews w/ photos, favorites, inbox |
| **Staff / Stylist** | `staff@bookmylook.az` | Salon Invite Code onboarding (`staff_profile === null` gate), daily/weekly schedule, confirm/decline/start/complete/no-show, at-salon payment settlement (`CASH` / `CARD_AT_POS`), shifts, breaks/time-off, portfolio upload |
| **Salon Owner** | `owner@bookmylook.az` | Multi-salon overview + `CHANGES_REQUESTED`/`SUSPENDED` banners, salon registration form (Tax ID/VOEN, multipart cert/cover/gallery, 7-day hours, on-demand GPS), calendar + staff/status filters + payment settlement, services CRUD, staff roster + Invite Code copy/regenerate, `daily`/`monthly` analytics charts |
| **System Admin** | `admin@bookmylook.az` | Salon approval queue with certificate preview & mandatory review note on `REJECTED`/`CHANGES_REQUESTED`, AI Reviews moderation queue for flagged toxic/spam/mismatch reviews, user & salon suspension/reactivation moderation, service categories CRUD, audit logs |

Quick demo buttons are available directly on `/(auth)/login` when `EXPO_PUBLIC_USE_MOCK_API=true`.

---

## Environment Configuration

Configure `.env` (see `.env.example`):

```env
EXPO_PUBLIC_API_URL=http://localhost:8000/api
EXPO_PUBLIC_USE_MOCK_API=true
```

To point the mobile client at the live Django REST backend:
1. Set `EXPO_PUBLIC_USE_MOCK_API=false`
2. Set `EXPO_PUBLIC_API_URL=https://<your-django-host>/api`

See [`docs/api-contract.md`](docs/api-contract.md) for the canonical REST + `multipart/form-data` contract expected by the backend, and the updated SRS v2.1.0 ([`docs/BookMyLook_SRS_v2.1.pdf`](docs/BookMyLook_SRS_v2.1.pdf) / [`docs/BookMyLook_SRS_v2.1.md`](docs/BookMyLook_SRS_v2.1.md)) including AI Review Insights (`FR-23`–`FR-25`, `NFR-10`).

Live web demo (GitHub Pages): https://emil2423.github.io/BookMyLook/

---

## Local Development & Verification

```bash
npm install
npm start          # Start Expo dev server
npm run android    # Launch Android emulator/device
npm run ios        # Launch iOS simulator (macOS)
npm run web        # Launch web preview

npx tsc --noEmit   # Strict TypeScript check
npm run lint       # Expo ESLint check
npm test           # Watch mode Jest tests
npm run test:coverage # Full Jest suite + 75% coverage gate on src/api, src/store, src/utils
```

---

## Compliance & Architecture Highlights
- **At-Salon Payment Only (`FR-08`, `NFR-08`):** Zero credit card/CVV/IBAN fields or card payment SDKs exist anywhere in the codebase (enforced by `__tests__/compliance/noPaymentCards.test.ts`).
- **Privacy & Accessibility (`NFR-08`, `NFR-09`):** Foreground location permission is requested only on explicit user tap (`Use My Location` / `Use Current GPS`), never on app mount; `allowFontScaling` is never disabled globally.
- **CI & EAS:** GitHub Actions (`.github/workflows/ci.yml`) runs TypeScript, ESLint, and Jest coverage on Node 22 for every push/PR to `main`; `eas.json` configures `development`, `preview`, and `production` builds.
