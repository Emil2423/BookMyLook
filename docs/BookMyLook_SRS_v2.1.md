# Software Requirements Specification (SRS)

> **Purpose:** This document provides a comprehensive description of the intended purpose, functionality, and requirements for the software system **BookMyLook (Multi-Salon Reservation & Management Platform)**. It serves as a communication tool between stakeholders, developers, and testers, ensuring a shared understanding of both functional and non-functional expectations.

---

## 1. Introduction

- **Software Name:** BookMyLook (Multi-Salon Reservation & Management Platform)
- **Prepared by:** Emil Məmmədhüseynov, Ülvi Hacıyev, Vüsal Əzimzadə, Günay Mehdiyeva, Nərmin Həsənova
- **Course:** IT Project Management
- **Version:** 2.1.0
- **Date:** December 2026
- **Revision Note:** `v2.1.0` adds AI Review Insights & Automated Moderation requirements (`FR-23`–`FR-25`, `NFR-10`), updates system architecture and interface definitions for the `ai_insights` module and Google Gemini API integration, and documents Expo Web deployment support.

---

## 2. Overall Description

### 2.1 Product Perspective

BookMyLook is a distributed, multi-tenant mobile, web, and backend reservation system designed to streamline grooming and beauty appointments for both men and women. The system follows a client-server architecture:

- **Client Application (React Native / Expo — TypeScript):** A cross-platform client application supporting **Android, iOS, and Expo Web** built with React Native, Expo (Managed Workflow), Expo Router, and React Native Paper (Material Design 3), paired with TanStack Query and Zustand, providing responsive, role-tailored interfaces for Customers, Salon Staff, Salon Owners, and System Admins.
- **Backend Services (Python / Django + Django REST Framework):** A secure RESTful API built on Python 3.12+, Django 5.x, and Django REST Framework (DRF) powering core business logic, transactional appointment scheduling, JWT authentication and role-based access control (`djangorestframework-simplejwt`), multi-criteria query filtering (`django-filter`), salon data management, the modular `ai_insights` app for asynchronous AI review analysis, flagging, and salon review summarization, and built-in Django Admin governance.
- **Data & Media Tier:** A relational database (**PostgreSQL 15+**, cloud-managed) storing users, multi-salon profiles, services, staff assignments, reservations, and reviews with strict ACID compliance—including two dedicated AI tables (`review_ai_analysis` and `salon_review_summaries`)—alongside cloud object storage (**Cloudinary / S3-compatible storage** via `django-storages`) for salon galleries, stylist portfolios, review photos, and onboarding documents.
- **Third-Party Services:** Cross-platform push notifications via **Expo Push Service** (routing through Firebase Cloud Messaging (FCM) on Android and Apple Push Notification service (APNs) on iOS), geolocation/mapping via `expo-location` & `react-native-maps` (supporting Google Maps Platform or OpenStreetMap), and **Google Gemini API (`gemini-flash-latest`)** over HTTPS for structured JSON sentiment analysis, spam/toxicity/rating-mismatch detection, and salon review summarization. Payment is handled on-site (**Pay-at-Salon**); no online payment gateway is integrated.

```text
+-----------------------------------------------------------------------------+
|                    Cross-Platform Client Application                        |
|        (React Native / Expo / TypeScript / Expo Router / MD3 — Web)         |
|          [Customer]         [Staff]         [Salon Owner]      [Admin]      |
+--------------------------------------+--------------------------------------+
                                       | HTTPS / REST / JSON (JWT)
                                       v
+-----------------------------------------------------------------------------+
|               Python Django + Django REST Framework Backend                 |
|  - SimpleJWT Auth & DRF RBAC         - Scheduling & Conflict Engine         |
|  - Multi-Salon Data Services         - Expo Push & Reminder Scheduler       |
|  - Built-in Django Admin             - In-Salon Billing & Vouchers          |
|  - AI Insights & Review Moderation                                          |
+-----------------+-----------------------------------------+-----------------+
                  |                                         |
                  v                                         v
+-----------------------------------+     +-----------------------------------+
|          PostgreSQL 15+           |     |       External Integrations       |
|     Database (ACID / Django ORM)  |     |   (Expo Push/FCM/APNs, Maps,      |
|   (+ AI analysis & summary tables)|     |    Media, Google Gemini LLM)      |
+-----------------------------------+     +-----------------------------------+
```

### 2.2 Product Functions

- **Multi-Salon Discovery & Geolocation:** Search, browse, and filter salons by gender specialisation (men's barbershop, women's salon, unisex beauty spa), location radius, ratings, and price range.
- **Service Catalog & Portfolio Viewing:** View services with transparent durations and prices, browse salon galleries, and inspect stylist portfolios.
- **Real-Time Dynamic Booking Engine:** Select one or multiple services, pick a preferred stylist or choose any available staff, view real-time time slots, and reserve without double-booking.
- **Role-Based User Portals:** Tailored workflows for 4 distinct roles (Customer, Staff, Salon Owner, System Admin).
- **Staff Scheduling & Availability Management:** Staff and owners can define working shifts, breaks, vacations, and service assignments.
- **Appointment Lifecycle Tracking:** Complete tracking from `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, to `CANCELLED` or `NO_SHOW`.
- **Automated Notifications & Reminders:** Push alerts for booking confirmations, slot reminders, cancellations, and status changes.
- **Reviews & Rating System:** Verified post-appointment reviews, star ratings, and photo feedback for salons and specific staff members.
- **AI Review Insights & Automated Moderation:** Asynchronous sentiment classification, toxicity/spam/rating-mismatch detection, AI-written salon review summaries (positive percentage, top strengths, and top complaints), and an Admin AI-flagged review moderation queue with audit logging and automatic rating recalculation.
- **Salon Business Management & Analytics:** Salon owners can track daily appointments, staff utilisation, revenue metrics, and customer retention.
- **Administrative Moderation & Governance:** System administrators review, approve, or suspend salon accounts, moderate AI-flagged reviews, enforce platform policies, and oversee system health.

### 2.3 User Characteristics

| User Role | Description & Technical Profile | Key Goals |
| --- | --- | --- |
| **Customer (Men & Women)** | Everyday mobile and web users with varying technical comfort. Accesses the app via Android, iOS, or web browsers. | Quickly find nearby salons, compare prices/ratings and AI-generated review summaries, schedule appointments with preferred stylists, and manage bookings effortlessly. |
| **Staff / Stylist** | Salon employees (barbers, hair stylists, estheticians, nail artists). Moderate mobile proficiency. | View daily appointment schedules, see customer notes/preferences, update appointment status in real time, and mark breaks/leave. |
| **Salon Owner** | Salon managers and entrepreneurs with basic-to-moderate administrative computer/mobile skills. | Onboard salon details, manage service lists, set pricing, assign staff shifts, view revenue/booking analytics, and attract new clients. |
| **System Admin** | Technical and operational administrators possessing advanced system knowledge. | Verify and approve new salons on the platform, moderate AI-flagged reviews and user disputes, monitor system uptime and security, and maintain category catalogs. |

### 2.4 Constraints

- **Platform & Hardware Constraints:** The cross-platform client supports Android 8.0 (Oreo, API Level 26) and higher, iOS 13.4 and higher, and modern desktop/mobile web browsers via Expo Web.
- **Language & Framework Constraints:** Client built using **TypeScript** with **React Native & Expo (Managed Workflow)**; backend services built using **Python 3.12+**, **Django 5.x**, and **Django REST Framework (DRF)**.
- **Network Connectivity:** Active internet connection (Wi-Fi or cellular data) is mandatory for live slot booking, schedule synchronisation, and real-time updates.
- **Concurrency & Double-Booking Prevention:** The scheduling engine must enforce strict transactional isolation (ACID) via Django's `transaction.atomic()` combined with PostgreSQL row-level pessimistic locking (`select_for_update()` / `SELECT ... FOR UPDATE`) and/or PostgreSQL exclusion constraints to eliminate simultaneous conflicting bookings for the same stylist slot.
- **Regulatory & Data Privacy:** Compliance with data protection regulations regarding sensitive user data (passwords, phone numbers, location data). Because payments are handled strictly on-site, no credit card numbers or banking credentials are stored or processed by the system. Passwords must be hashed using **BCrypt** (work factor 12 via Django's `BCryptSHA256PasswordHasher`).
- **AI Processing Isolation & Graceful Degradation:** LLM-powered review analysis and summarization must run asynchronously off the review write path so user review submissions are never blocked or failed by external AI latency or outages. Prompt inputs must sanitize delimiter-injection tags, and the system must degrade gracefully when the LLM provider is unavailable or unconfigured (returning empty valid summaries without breaking salon discovery).

---

## 3. Functional Requirements

| ID | Description | Priority |
| --- | --- | --- |
| **FR-01** | **User Registration & Profile Creation:** The system shall allow Customers, Salon Owners, and Staff to register using an email/phone number and secure password, selecting their respective user role. | High |
| **FR-02** | **Role-Based Authentication (RBAC):** The Django REST Framework backend (via `djangorestframework-simplejwt`) shall authenticate users and issue JSON Web Tokens (JWT) containing role claims (`ROLE_CUSTOMER`, `ROLE_STAFF`, `ROLE_OWNER`, `ROLE_ADMIN`) enforced by custom DRF permission classes to restrict API endpoint access. | High |
| **FR-03** | **Multi-Salon Search & Filtering:** The system shall allow Customers to search salons by keyword, location (distance/map), and filter by target demographic (Men, Women, Unisex), service category, ratings, and price range. | High |
| **FR-04** | **Salon Profile & Catalog Display:** The system shall display detailed salon profiles including business name, address, contact details, operating hours, cover photos, service list with prices and estimated durations, and customer reviews. | High |
| **FR-05** | **Staff Selection by Customer:** The system shall permit the Customer to either select a specific stylist/specialist for their service or opt for "Any Available Specialist". | Medium |
| **FR-06** | **Real-Time Slot Generation:** The system shall dynamically generate available time slots based on the salon's operating hours, existing bookings, staff shift schedules, and cumulative service duration. | High |
| **FR-07** | **Appointment Booking & Locking:** The system shall allow Customers to confirm an appointment reservation and immediately reserve the chosen slot with transactional integrity to prevent concurrent collisions. | High |
| **FR-08** | **Pay-at-Salon Settlement & Digital Voucher:** The system shall operate on a "Pay-at-Salon" model (in-person cash or card settlement at the salon counter), generating a digital booking voucher, estimated cost breakdown, and appointment confirmation code without processing online financial transactions. | High |
| **FR-09** | **Booking Rescheduling & Cancellation:** The system shall allow Customers to reschedule or cancel appointments up to a policy-defined threshold (e.g., at least 2 hours before the appointment start time). | High |
| **FR-10** | **Customer Booking History:** The system shall provide Customers with a chronological view of their upcoming, completed, and cancelled reservations with full invoice breakdowns. | Medium |
| **FR-11** | **Staff Daily Schedule Dashboard:** The system shall provide Staff with a dedicated daily/weekly calendar view of their assigned appointments, customer names, and requested services. | High |
| **FR-12** | **Staff Appointment Status Updates:** The system shall allow assigned Staff members to mark an appointment as `In-Progress`, `Completed`, or `No-Show`. | High |
| **FR-13** | **Staff Availability & Break Management:** The system shall allow Staff (and Salon Owners) to block out personal breaks, lunch hours, or days off, automatically removing those slots from customer availability. | Medium |
| **FR-14** | **Salon Registration & Onboarding:** The system shall allow Salon Owners to submit their salon profile, business registration certificate, tax ID, physical address, and contact details for Admin review. | High |
| **FR-15** | **Service Management (CRUD):** The system shall allow Salon Owners to create, read, update, and delete services, specifying name, category, gender applicability (Men/Women/All), price, and duration in minutes. | High |
| **FR-16** | **Staff Roster Management (CRUD):** The system shall allow Salon Owners to invite, add, assign, and remove staff members, linking them to specific services they are qualified to perform. | High |
| **FR-17** | **Salon Business Analytics:** The system shall provide Salon Owners with reports and visual charts showing daily/monthly revenue, appointment volume, peak hours, and top-performing staff. | Medium |
| **FR-18** | **Customer Review & Rating Submission:** The system shall allow Customers to submit a 1-to-5 star rating and written review for a salon and staff member only after an appointment status is `Completed`. | Medium |
| **FR-19** | **Push Notification Dispatch:** The system shall send automated push notifications via **Expo Push Service** (delivering through FCM on Android and APNs on iOS) to Customers and Staff for booking confirmations, 2-hour reminders, cancellations, and status transitions. | Medium |
| **FR-20** | **Admin Salon Approval Workflow:** The system shall provide the Platform Admin with an administrative dashboard (via the mobile/web Admin portal and/or built-in Django Admin) to inspect, approve, reject, or request changes on pending salon applications. | High |
| **FR-21** | **Platform User Moderation:** The system shall allow the Platform Admin to view registered accounts, suspend or deactivate fraudulent salons or abusive users, and view audit logs. | High |
| **FR-22** | **Platform Category & Tag Management:** The system shall allow the Platform Admin to manage global service taxonomy (e.g., Haircut, Coloring, Facial, Beard Grooming, Manicure/Pedicure). | Low |
| **FR-23** | **AI Review Classification & Anomaly Flagging:** Upon `POST /reviews/`, the `ai_insights` module shall asynchronously classify written review text via Google Gemini (`gemini-flash-latest`) into `positive`, `neutral`, or `negative` sentiment and detect `is_toxic`, `is_spam`, and `rating_mismatch` (with a deterministic safeguard flagging 4–5★ negative or 1–2★ positive text). Textless reviews shall derive sentiment deterministically (`source: rating_only`) without calling the LLM. Any flagged review shall be stored in `review_ai_analysis` with `moderation_status = PENDING_REVIEW`. | Medium |
| **FR-24** | **AI Salon Review Summary Display:** The system shall aggregate visible (non-hidden) reviews per salon into `salon_review_summaries` (`summary_text`, `top_positives`, `top_complaints`, `positive_percent`, `review_count`), served publicly via `GET /api/ai/salons/{salon_id}/review-summary/` only for `APPROVED` salons with active owners. The client shall render these insights in `AiReviewSummaryCard` on the Salon Profile with automatic refresh after review submission, hiding gracefully when no summary exists yet. | Medium |
| **FR-25** | **Admin AI-Flagged Review Moderation & Rating Recalculation:** The system shall provide Platform Admins (`ROLE_ADMIN`) with an **AI Reviews** moderation queue (`GET /api/ai/admin/flagged-reviews/?status=PENDING_REVIEW|OK|HIDDEN|ALL`) and decision endpoint (`PATCH /api/ai/admin/flagged-reviews/{review_id}/`) to approve (`OK`) or hide (`HIDDEN`) flagged reviews with an optional note. Hiding a review shall remove it from public listings, recalculate salon average ratings, regenerate the salon AI summary, and record the action in `AuditLog`. | High |

---

## 4. Non-Functional Requirements

| ID | Category | Requirement |
| --- | --- | --- |
| **NFR-01** | Performance | The Django REST Framework API shall process and respond to 95% of standard read requests (salon search, profile view) within 500 ms under a concurrent load of 500 users. Booking slot calculation and reservation submission shall complete within 1.5 seconds. |
| **NFR-02** | Security | All network communications must occur over TLS 1.3 (HTTPS). Sensitive passwords must be hashed using BCrypt (work factor 12 via Django's `BCryptSHA256PasswordHasher`). API endpoints must be guarded with stateless JWT access tokens (`djangorestframework-simplejwt`) with a 24-hour expiration, supplemented by rotating refresh tokens. Role-based DRF permission classes (`BasePermission`) must be enforced on all protected views and viewsets. |
| **NFR-03** | Reliability & Availability | The backend API and managed database services shall maintain an uptime of 99.5% during normal business operational hours (07:00 to 23:00). Daily automated cloud PostgreSQL backups must be retained for at least 30 days. |
| **NFR-04** | Concurrency & Integrity | PostgreSQL must maintain strict ACID transaction properties. The appointment booking service in Django must execute within `transaction.atomic()` and employ PostgreSQL row-level pessimistic locking (`select_for_update()` generating `SELECT ... FOR UPDATE`) and/or PostgreSQL exclusion constraints to guarantee zero double-bookings. |
| **NFR-05** | Usability & UX | The React Native (Expo) application must follow Material Design 3 guidelines (via React Native Paper). First-time users shall be able to search and complete a salon booking within 4 steps without requiring a user manual. The UI must support both Dark and Light themes and clearly differentiate services for Men, Women, and Unisex. |
| **NFR-06** | Scalability & Maintainability | The backend architecture shall follow modular Django App & Layered Service Architecture principles (`ViewSet / Serializer -> Service -> ORM Model`) with automated OpenAPI/Swagger documentation (`drf-spectacular`) to enable horizontal scaling behind a reverse proxy or load balancer and smooth future migration to microservices. |
| **NFR-07** | Portability & Compatibility | The cross-platform client shall support Android OS devices running Android 8.0 (API Level 26) through Android 15 (API Level 35), iOS devices running iOS 13.4 and higher across screen sizes from 5-inch phones to 10-inch tablets, and modern desktop/mobile web browsers via Expo Web (deployed on GitHub Pages with `AsyncStorage` session persistence). |
| **NFR-08** | Data Privacy & Compliance | The system shall enforce data minimization, storing only essential customer identification data (name, email, phone number) and location coordinates while actively in use. No payment card or banking data shall ever be requested or stored. |
| **NFR-09** | Localization & Accessibility | The client shall externalize all UI strings via structured JSON locale files (`en.json`, `az.json`) managed by `i18next` / `react-i18next` to support multi-language localization (Azerbaijani and English) and respect OS-level dynamic font scaling for accessibility. |
| **NFR-10** | AI Reliability & Safety | External Google Gemini API calls shall execute asynchronously in background threads with bounded timeouts (`60s`) and retry handling so review submission never fails due to LLM latency or outages. Prompt inputs shall strip delimiter-injection tags (e.g., `<review>`), responses shall undergo strict JSON schema validation, and only review text plus star rating (no user PII) shall be transmitted to the LLM. |

---

## 5. External Interface Requirements

### User Interfaces (UI)

- **Cross-Platform Client UI:** Built using React Native, Expo (Managed Workflow), TypeScript, Expo Router, and React Native Paper following Material Design 3 specifications, with TanStack Query for server state and Zustand for client session/booking state across Android, iOS, and Expo Web.
- **Layouts & Navigation:** Bottom tab navigation bar for Customers (Explore, Bookings, Favorites, Profile); tabbed navigation for Salon Owners (Overview, Calendar, Services, Staff, Analytics); clean timeline view for Staff schedules; dedicated Admin moderation view (including the **AI Reviews** moderation tab for flagged reviews) alongside Django Admin.
- **AI Review Summary Card:** Displayed on Salon Profile screens via `AiReviewSummaryCard`, showing the summary paragraph, positive sentiment percentage badge, top strengths, top complaints, and review count; automatically refreshes after new review submission and hides gracefully when unavailable.
- **Adaptive Forms:** Input fields with client-side validation for dates, phone numbers, and interactive time-slot selection widgets.

### Hardware Interfaces

- **Client Device:** Standard Android or iOS smartphone/tablet (or desktop browser for Expo Web) with touchscreen or pointer input, GPS module (accessed via `expo-location` for proximity-based salon sorting), and camera/photo library (accessed via `expo-image-picker` for uploading salon gallery, review, and onboarding images).
- **Server Infrastructure:** Managed cloud PaaS host (e.g., Railway, Render, or Fly.io; minimum 1–2 vCPU, 1–4 GB RAM running Python 3.12+ with Gunicorn) paired with a managed cloud PostgreSQL 15+ database instance.

### Software Interfaces

- **Python / Django REST Backend:** Python 3.12+ runtime, Django 5.x, Django REST Framework (DRF), `djangorestframework-simplejwt`, `django-filter`, `drf-spectacular` (OpenAPI 3), and APScheduler (or Celery / scheduled task worker) for 2-hour reminder triggers.
- **AI Insights Service (Google Gemini API — `gemini-flash-latest`):** Integrated via the `ai_insights` Django app over HTTPS to classify review sentiment, detect toxic/spam/rating-mismatch anomalies, and generate salon review summaries. Includes the `python manage.py analyze_reviews` management command for initial backfill and stale-summary regeneration.
- **Relational Database Management System:** Cloud-managed PostgreSQL 15+ communicating via `psycopg` (v3) and Django ORM.
- **Cloud Media Storage:** Cloudinary or S3-compatible object storage integrated via `django-storages` for hosting salon galleries, stylist portfolios, review photos, and registration certificates.
- **Expo Push Service (`expo-notifications` & `exponent-server-sdk`):** Integrated between the Django backend and Expo client to reliably deliver background and foreground notifications via FCM (Android) and APNs (iOS).
- **Geolocation & Mapping (`expo-location` & `react-native-maps`):** Integrated in the client and backend for address geocoding, distance calculations, and interactive map rendering (supporting Apple Maps, Google Maps Platform, or OpenStreetMap), with a graceful location-list fallback on web and standalone Android builds without a Maps API key.

*(Note: No third-party payment gateway SDK is required; all payments are settled on-site directly at the salon counter.)*

### Communications Interfaces

- **Application Layer Protocols:** RESTful APIs over HTTPS using standard HTTP verbs (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`). CORS allowlisting (`CORS_ALLOWED_ORIGINS`) permits requests from the hosted Expo Web origin.
- **Payload Format:** JSON (`application/json`) with UTF-8 character encoding for standard API request and response payloads, and `multipart/form-data` for media and document uploads.
- **Authentication Header:** `Authorization: Bearer <token>` for all protected endpoints.

---

## 6. Assumptions and Dependencies

### Assumptions

- **Constant Network Access:** It is assumed that customers, salon owners, and staff have active cellular or Wi-Fi data connectivity when scheduling or confirming appointments.
- **In-Person Payment Settlement:** Customers settle service charges directly at the physical salon counter upon arrival or completion of service (via cash or salon POS terminal).
- **Salon Punctuality & Honor System:** Salons and staff are assumed to honor verified reservations made through the system without bypassing the app for walk-ins during booked slots.
- **Accurate Geolocation:** Customers grant location permissions to the client application for proximity-based salon sorting.
- **Single Time Zone per Salon:** Salons operate within a consistent regional time zone, eliminating multi-timezone scheduling ambiguities within a single salon branch.

### Dependencies

- **Third-Party API Availability:** The system depends on the uninterrupted uptime of Expo Push Service, Firebase Cloud Messaging (FCM), Apple Push Notification service (APNs), cloud object storage, and geolocation/maps APIs.
- **AI LLM Provider (Google Gemini API):** AI review classification and summarization depend on the availability of the Google Gemini API and a valid `GEMINI_API_KEY` environment variable. Core booking, review submission, and salon browsing workflows continue uninterrupted if the AI provider is unavailable or unconfigured.
- **Client Runtime & Build Tooling:** The application relies on the React Native & Expo SDK targeting Android SDK 26+, iOS 13.4+, and modern web browsers via Expo Web (GitHub Pages).
- **Backend & Database Hosting Provider:** Continuous managed cloud PaaS availability for the Django/DRF API server and cloud-hosted PostgreSQL 15+ database instance.

---

## 7. Appendices

### Appendix Notes

- **Future Scope — AI Hairstyle & Beard Preview:** Separate from the implemented text-based **AI Review Insights & Moderation** features (`FR-23`–`FR-25`), future versions can integrate an augmented reality (AR) or AI face-filter tool allowing men and women to visualize haircuts before booking.
- **Dynamic Surge Pricing & Loyalty Points:** Future releases may introduce loyalty reward points, referral discounts, and dynamic pricing during peak salon hours.

---

## Glossary

| Term | Definition |
| --- | --- |
| **SRS** | Software Requirements Specification; the formal requirements document defining system expectations and scope. |
| **Multi-Tenant / Multi-Salon** | An architectural model where multiple independent salon businesses operate within a single shared application ecosystem. |
| **RBAC** | Role-Based Access Control; a security mechanism restricting system access and actions based on user roles (Admin, Owner, Staff, Customer). |
| **JWT** | JSON Web Token; a compact, URL-safe means of representing claims securely between two parties (used for stateless user authentication). |
| **Expo Push / FCM / APNs** | Expo's unified push notification service that dispatches alerts through Google's Firebase Cloud Messaging (FCM) on Android and Apple Push Notification service (APNs) on iOS. |
| **DRF (Django REST Framework)** | A flexible Python toolkit built on top of Django for rapidly building secure, browsable, and well-structured RESTful Web APIs. |
| **ACID** | Atomicity, Consistency, Isolation, Durability; database transaction properties ensuring data validity despite errors or crashes. |
| **Time Slot** | A discrete block of time (e.g., 30 or 45 minutes) allocated to a specific staff member for a selected grooming service. |
| **No-Show** | A status indicating that a customer did not arrive for their confirmed appointment without canceling in advance. |
| **React Native / Expo** | A cross-platform framework and developer platform for building native Android, iOS, and Web apps from a single TypeScript/React codebase. |
| **REST** | Representational State Transfer; an architectural style for distributed hypermedia systems communicating over HTTP. |
| **LLM (Large Language Model)** | A neural network model (here, Google Gemini `gemini-flash-latest`) used to analyze natural-language review text, detect anomalies, and generate concise structured summaries. |
| **Sentiment Analysis** | Automated classification of review text into `positive`, `neutral`, or `negative` polarity to measure customer satisfaction and detect mismatches with star ratings. |
