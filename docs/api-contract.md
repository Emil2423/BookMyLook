# BookMyLook Canonical REST & Multipart API Contract

This document defines the canonical API contract between the **BookMyLook Expo/React Native Mobile App** (`src/api/*.ts`, `src/types/*.ts`) and the **Django + DRF + PostgreSQL** backend.

- **Base URL:** `EXPO_PUBLIC_API_URL` (default `http://localhost:8000/api`)
- **Authentication:** JWT Bearer token (`Authorization: Bearer <access>`), single-flight token refresh via `POST /auth/refresh/` with `{ refresh }`.
- **List Responses:** Both plain JSON arrays (`T[]`) and DRF paginated payloads (`{ count, next, previous, results }`) are accepted (`unwrapList`).
- **Decimal Serialization:** DRF `DecimalField` strings (e.g. `"25.00"`) and JSON numbers are both supported cleanly via `toNumber`.

---

## 1. Domain Enums & Core Business Rules

- `UserRole`: `"CUSTOMER" | "STAFF" | "OWNER" | "ADMIN"`
- `GenderType`: `"MEN" | "WOMEN" | "UNISEX"`
- `GenderApplicability`: `"MEN" | "WOMEN" | "ALL"`
- `SalonStatus`: `"PENDING" | "APPROVED" | "REJECTED" | "CHANGES_REQUESTED" | "SUSPENDED"`
- `AppointmentStatus`: `"PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "NO_SHOW"`
- `PaymentStatus`: `"UNPAID" | "PAID"` (`UNPAID` at creation; in-person settlement only at salon counter)
- `PaymentMethod`: `"CASH" | "CARD_AT_POS"` (zero online card/CVV collection anywhere)
- `TimeOffType`: `"BREAK" | "LUNCH" | "VACATION" | "DAY_OFF"`
- `ReviewSentiment`: `"positive" | "neutral" | "negative"`
- `ReviewModerationStatus`: `"OK" | "PENDING_REVIEW" | "HIDDEN"`

### Key Workflow Rules
1. **Initial Booking Status (`POST /appointments/`):** Bookings start in `PENDING` status while immediately reserving/locking the specialist slot (`409 Conflict` on double-booking collision). Salon Staff or the Salon Owner confirm (`CONFIRMED`) or decline (`CANCELLED`) the request.
2. **2-Hour Cutoff (`FR-07`):** Customers cannot reschedule or cancel an appointment when `< 2 hours` remain before `start_datetime` (returns `400 Bad Request` / `403 Forbidden`).
3. **At-Salon Payment (`FR-08`):** Online payments and card/IBAN fields are omitted by design. Staff or Owner settles payment at the salon counter as `CASH` or `CARD_AT_POS`.
4. **Staff Onboarding (`POST /staff/join-salon/`):** Self-registered `STAFF` users start with `staff_profile: null` and enter an owner-generated Salon Invite Code (`BML-...`) to join a salon and unlock their workspace.

---

## 2. Auth & Profile (`/auth/...`)

| Method | Path | Body / Params | Response |
|---|---|---|---|
| `POST` | `/auth/login/` | `{ email, password }` | `{ access, refresh, user? }` |
| `POST` | `/auth/register/` | `{ full_name, email, phone, password, role }` (`CUSTOMER \| STAFF \| OWNER`) | `{ access, refresh, user }` or `User` |
| `POST` | `/auth/refresh/` | `{ refresh }` | `{ access, refresh? }` |
| `GET` | `/auth/me/` | — | `User` (includes `staff_profile: StaffProfile \| null`) |
| `PATCH` | `/auth/me/` | `{ full_name?, phone? }` | `User` |
| `POST` | `/auth/device-tokens/` | `{ expo_push_token, platform }` (`"IOS" \| "ANDROID"`) | `DeviceToken` |
| `DELETE` | `/auth/device-tokens/` | Body/Query `expo_push_token` | `204 No Content` |

---

## 3. Public Discovery & Slots

| Method | Path | Params / Query | Response |
|---|---|---|---|
| `GET` | `/categories/` | — | `ServiceCategory[]` |
| `GET` | `/salons/` | `search`, `city`, `gender_type`, `category_id`, `min_rating`, `min_price`, `max_price`, `lat`, `lng`, `radius_km` | `Salon[]` (`APPROVED` only) |
| `GET` | `/salons/{id}/` | — | `Salon` (with `operating_hours`, `photos`, `services`, `staff`) |
| `GET` | `/salons/{id}/slots/` | `date` (`YYYY-MM-DD`), `service_ids` (comma-separated IDs), `staff_id?` | `TimeSlot[]` |
| `GET` | `/salons/{id}/reviews/` | — | `Review[]` |

---

## 4. Customer Portal

| Method | Path | Body / Content-Type | Response |
|---|---|---|---|
| `GET` | `/appointments/` | JSON | `Appointment[]` |
| `POST` | `/appointments/` | `{ salon_id, staff_id \| null, any_staff_requested, service_ids, start_datetime, customer_note? }` | `Appointment` (`status: "PENDING"`) or `409 Conflict` |
| `GET` | `/appointments/{id}/voucher/` | JSON | `Appointment` |
| `POST` | `/appointments/{id}/reschedule/` | `{ start_datetime, staff_id?, any_staff_requested? }` | `Appointment` or `400` (<2h) / `409` |
| `POST` | `/appointments/{id}/cancel/` | `{ cancellation_reason? }` | `Appointment` or `400` (<2h) |
| `GET` | `/favorites/` | JSON | `Favorite[]` |
| `POST` | `/favorites/` | `{ salon_id }` | `201 Created` |
| `DELETE` | `/favorites/{salonId}/` | JSON | `204 No Content` |
| `POST` | `/reviews/` | JSON or `multipart/form-data` (`appointment_id`, `rating`, `comment`, `photos`) | `Review` (requires `COMPLETED` appointment without prior review) |
| `GET` | `/notifications/` | JSON | `NotificationItem[]` |
| `PATCH` | `/notifications/{id}/read/` | JSON | `NotificationItem` |
| `POST` | `/notifications/read-all/` | JSON | `204 No Content` |

---

## 5. Staff Portal (`/staff/...`)

| Method | Path | Body / Content-Type | Response |
|---|---|---|---|
| `POST` | `/staff/join-salon/` | `{ invite_code, specialization?, bio? }` | `StaffProfile` |
| `GET` | `/staff/schedule/` | Query `from?`, `to?` (ISO datetime) | `Appointment[]` |
| `PATCH` | `/staff/appointments/{id}/status/` | `{ status, reason? }` | `Appointment` |
| `PATCH` | `/staff/appointments/{id}/payment/` | `{ method: "CASH" \| "CARD_AT_POS", status: "PAID" }` | `Appointment` |
| `GET` | `/staff/shifts/` | JSON | `StaffShift[]` |
| `POST` | `/staff/shifts/` | `{ day_of_week, start_time, end_time }` | `StaffShift` |
| `PATCH` | `/staff/shifts/{id}/` | Partial `StaffShift` | `StaffShift` |
| `DELETE` | `/staff/shifts/{id}/` | JSON | `204 No Content` |
| `GET` | `/staff/time-off/` | JSON | `StaffTimeOff[]` |
| `POST` | `/staff/time-off/` | `{ start_datetime, end_datetime, type, reason? }` | `StaffTimeOff` |
| `DELETE` | `/staff/time-off/{id}/` | JSON | `204 No Content` |
| `GET` | `/staff/portfolio-photos/` | JSON | `StaffPortfolioPhoto[]` |
| `POST` | `/staff/portfolio-photos/` | `multipart/form-data` (`image`, `caption?`) | `StaffPortfolioPhoto` |
| `DELETE` | `/staff/portfolio-photos/{id}/` | JSON | `204 No Content` |

---

## 6. Salon Owner Portal (`/owner/...`)

Mutations below return `403 Forbidden` when the target salon has `status === "SUSPENDED"`.

| Method | Path | Body / Content-Type | Response |
|---|---|---|---|
| `GET` | `/owner/salons/` | JSON | `Salon[]` |
| `POST` | `/owner/salons/` | JSON or `multipart/form-data` (includes `registration_certificate`, `cover_photo`) | `Salon` (`status: "PENDING"`) |
| `PATCH` | `/owner/salons/{id}/` | JSON or `multipart/form-data` | `Salon` |
| `PUT` | `/owner/salons/{id}/operating-hours/` | `{ operating_hours: Array<{ day_of_week, open_time, close_time, is_closed }> }` | `SalonOperatingHour[]` |
| `POST` | `/owner/salons/{id}/photos/` | `multipart/form-data` (`image`) | `SalonPhoto` |
| `DELETE` | `/owner/salons/{id}/photos/{photoId}/` | JSON | `204 No Content` |
| `POST` | `/owner/salons/{id}/invite-code/` | JSON | `{ invite_code }` |
| `GET` | `/owner/salons/{id}/services/` | JSON | `Service[]` |
| `POST` | `/owner/salons/{id}/services/` | `{ category_id, name, description?, gender_applicability, price, duration_minutes, is_active? }` | `Service` |
| `PATCH` | `/owner/salons/{id}/services/{serviceId}/` | Partial service payload | `Service` |
| `DELETE` | `/owner/salons/{id}/services/{serviceId}/` | JSON | `204 No Content` |
| `GET` | `/owner/salons/{id}/staff/` | JSON | `StaffProfile[]` |
| `POST` | `/owner/salons/{id}/staff/` | `{ email, full_name?, phone?, specialization?, service_ids }` | `StaffProfile` |
| `PATCH` | `/owner/salons/{id}/staff/{staffId}/` | `{ specialization?, bio?, service_ids?, is_active? }` | `StaffProfile` |
| `DELETE` | `/owner/salons/{id}/staff/{staffId}/` | JSON | `204 No Content` |
| `POST` | `/owner/salons/{id}/staff/{staffId}/shifts/` | `{ day_of_week, start_time, end_time }` | `StaffShift` |
| `POST` | `/owner/salons/{id}/staff/{staffId}/time-off/` | `{ start_datetime, end_datetime, type, reason? }` | `StaffTimeOff` |
| `GET` | `/owner/salons/{id}/appointments/` | Query `staff_id?`, `status?` | `Appointment[]` |
| `PATCH` | `/owner/salons/{id}/appointments/{apptId}/status/` | `{ status, reason? }` | `Appointment` |
| `PATCH` | `/owner/salons/{id}/appointments/{apptId}/payment/` | `{ method: "CASH" \| "CARD_AT_POS", status: "PAID" }` | `Appointment` |
| `GET` | `/owner/salons/{id}/analytics/` | Query `period` (`daily \| monthly`) | `OwnerAnalytics` |

---

## 7. Platform Admin Portal (`/admin/...`)

| Method | Path | Body / Params | Response |
|---|---|---|---|
| `GET` | `/admin/salons/` | Query `status?` (`PENDING \| APPROVED \| REJECTED \| CHANGES_REQUESTED \| SUSPENDED`) | `Salon[]` |
| `PATCH` | `/admin/salons/{id}/review/` | `{ status, admin_note? }` (`admin_note` required for `REJECTED` and `CHANGES_REQUESTED`) | `Salon` |
| `GET` | `/admin/users/` | JSON | `User[]` |
| `PATCH` | `/admin/users/{id}/moderate/` | `{ is_active, reason? }` | `User` |
| `GET` | `/admin/audit-logs/` | JSON | `AuditLog[]` |
| `GET` | `/admin/categories/` | JSON | `ServiceCategory[]` |
| `POST` | `/admin/categories/` | `{ name, description?, is_active? }` | `ServiceCategory` |
| `PATCH` | `/admin/categories/{id}/` | Partial category | `ServiceCategory` |
| `DELETE` | `/admin/categories/{id}/` | JSON | `204 No Content` |

---

## 8. AI Review Insights & Moderation (`/ai/...`)

Powered by the backend `ai_insights` app using **Google Gemini (`gemini-flash-latest`)**. Review classification and summary generation run asynchronously in background threads off the `POST /reviews/` write path; textless reviews derive sentiment deterministically (`source: "rating_only"`).

| Method | Path | Auth | Body / Params | Response |
|---|---|---|---|---|
| `GET` | `/ai/salons/{salon_id}/review-summary/` | Public (`APPROVED` salons with active owner) | — | `SalonReviewSummary` (`salon_id`, `summary_text`, `top_positives`, `top_complaints`, `positive_percent`, `review_count`, `updated_at`) |
| `GET` | `/ai/admin/flagged-reviews/` | `ROLE_ADMIN` | Query `status?` (`PENDING_REVIEW \| OK \| HIDDEN \| ALL`, default `PENDING_REVIEW`) | `FlaggedReview[]` |
| `PATCH` | `/ai/admin/flagged-reviews/{review_id}/` | `ROLE_ADMIN` | `{ moderation_status: "OK" \| "HIDDEN", note? }` | `FlaggedReview` (hiding removes from public listings, recalculates salon ratings, regenerates summary, logs to `AuditLog`) |
