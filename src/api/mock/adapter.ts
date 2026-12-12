import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import type {
  Appointment,
  AuditLog,
  NotificationItem,
  OwnerAnalytics,
  Salon,
  SalonOperatingHour,
  StaffProfile,
  User,
} from "@/types/models";
import type { AppointmentStatus, GenderType, PaymentMethod, SalonStatus } from "@/types/enums";
import { canModifyAppointment, toNumber } from "@/utils/booking";
import { haversineKm } from "@/utils/maps";
import { normalizeRole } from "@/utils/role";
import { getMockDb, nextMockId } from "./db";
import { generateSalonSlots } from "./slots";

let fallbackSessionToken: string | null = null;

export function setMockSessionToken(token: string | null): void {
  fallbackSessionToken = token;
}

function makeResponse<T>(
  config: InternalAxiosRequestConfig,
  status: number,
  data: T,
): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: String(status),
    headers: {},
    config,
  };
}

function makeHttpError(
  config: InternalAxiosRequestConfig,
  status: number,
  detail: string | Record<string, string[]>,
): never {
  const data = typeof detail === "string" ? { detail } : detail;
  throw new AxiosError(
    typeof detail === "string" ? detail : "Validation error",
    String(status),
    config,
    undefined,
    {
      data,
      status,
      statusText: String(status),
      headers: {},
      config: config as InternalAxiosRequestConfig & { headers: AxiosHeaders },
    },
  );
}

function parseBody(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof raw === "object" && "_parts" in (raw as Record<string, unknown>)) {
    const out: Record<string, unknown> = {};
    const parts = (raw as { _parts: [string, unknown][] })._parts;
    for (const [k, v] of parts) {
      if (k in out) {
        const existing = out[k];
        out[k] = Array.isArray(existing) ? [...existing, v] : [existing, v];
      } else {
        out[k] = v;
      }
    }
    return out;
  }
  if (typeof FormData !== "undefined" && raw instanceof FormData) {
    const out: Record<string, unknown> = {};
    raw.forEach((v, k) => {
      if (k in out) {
        const existing = out[k];
        out[k] = Array.isArray(existing) ? [...existing, v] : [existing, v];
      } else {
        out[k] = v;
      }
    });
    return out;
  }
  return raw as Record<string, unknown>;
}

function extractImageUri(value: unknown, fallbackSeed: string): string {
  if (typeof value === "string" && value.trim()) return value;
  if (value && typeof value === "object" && "uri" in (value as Record<string, unknown>)) {
    return String((value as { uri: string }).uri);
  }
  if (fallbackSeed.includes("salon2")) return "local://ganjlik-beauty";
  if (fallbackSeed.includes("spa")) return "local://heritage-spa";
  return "local://nizami-barber";
}

function parseUrlAndQuery(config: InternalAxiosRequestConfig): {
  path: string;
  query: URLSearchParams;
} {
  const rawUrl = config.url ?? "";
  const [rawPath, qs] = rawUrl.split("?");
  const query = new URLSearchParams(qs ?? "");
  if (config.params && typeof config.params === "object") {
    for (const [k, v] of Object.entries(config.params as Record<string, unknown>)) {
      if (v !== undefined && v !== null && v !== "") {
        query.set(k, String(v));
      }
    }
  }
  let path = rawPath.replace(/^https?:\/\/[^/]+/, "").replace(/^\/api/, "");
  if (!path.startsWith("/")) path = `/${path}`;
  if (!path.endsWith("/")) path = `${path}/`;
  return { path, query };
}

function buildToken(userId: number, kind: "access" | "refresh"): string {
  return `mock-${kind}-${userId}-${Date.now()}`;
}

function parseTokenUserId(token: string | null): number | null {
  if (!token) return null;
  const match = token.match(/^mock-(?:access|refresh)-(\d+)-/);
  return match ? Number(match[1]) : null;
}

function getAuthenticatedUser(config: InternalAxiosRequestConfig): User | null {
  const db = getMockDb();
  const authHeader =
    (config.headers?.Authorization as string | undefined) ??
    (config.headers?.authorization as string | undefined);
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const token = bearer ?? fallbackSessionToken;
  const userId = parseTokenUserId(token);
  if (!userId) return null;
  const found = db.users.find((u) => u.id === userId && u.is_active);
  if (!found) return null;
  return sanitizeUser(found);
}

function requireUser(config: InternalAxiosRequestConfig): User {
  const user = getAuthenticatedUser(config);
  if (!user) {
    makeHttpError(config, 401, "Authentication credentials were not provided.");
  }
  return user;
}

function sanitizeUser(user: User & { password?: string }): User {
  const db = getMockDb();
  const { password: _pw, ...clean } = user;
  const staffProfile = db.staffProfiles.find((sp) => sp.user_id === user.id) ?? null;
  if (clean.role === "STAFF") {
    return {
      ...clean,
      staff_profile: staffProfile
        ? {
            ...staffProfile,
            salon_name: db.salons.find((s) => s.id === staffProfile.salon_id)?.name,
            portfolio_photos: db.staffPortfolioPhotos.filter((p) => p.staff_id === staffProfile.id),
            shifts: db.staffShifts.filter((sh) => sh.staff_id === staffProfile.id),
          }
        : null,
    };
  }
  return clean;
}

function enrichSalon(salon: Salon, currentUserId: number | null, lat?: number, lng?: number): Salon {
  const db = getMockDb();
  const salonServices = db.services.filter((s) => s.salon_id === salon.id && s.is_active);
  const minPrice =
    salonServices.length > 0
      ? Math.min(...salonServices.map((s) => toNumber(s.price)))
      : undefined;
  const reviewCount = db.reviews.filter((r) => r.salon_id === salon.id).length;
  const distanceKm =
    lat !== undefined && lng !== undefined && salon.latitude !== null && salon.longitude !== null
      ? haversineKm(lat, lng, toNumber(salon.latitude), toNumber(salon.longitude))
      : undefined;
  const isFav =
    currentUserId !== null &&
    db.favorites.some((f) => f.customer_id === currentUserId && f.salon_id === salon.id);

  return {
    ...salon,
    min_price: minPrice,
    review_count: reviewCount,
    distance_km: distanceKm,
    is_favorite: isFav,
  };
}

function hydrateAppointment(appt: Appointment): Appointment {
  const db = getMockDb();
  const customer = db.users.find((u) => u.id === appt.customer_id);
  const salon = db.salons.find((s) => s.id === appt.salon_id);
  const staff = db.staffProfiles.find((sp) => sp.id === appt.staff_id);
  const services = db.appointmentServices.filter((item) => item.appointment_id === appt.id);
  const payment = db.payments.find((p) => p.appointment_id === appt.id);
  const hasReview = db.reviews.some((r) => r.appointment_id === appt.id);
  return {
    ...appt,
    customer_name: customer?.full_name ?? appt.customer_name,
    customer_phone: customer?.phone ?? appt.customer_phone,
    salon_name: salon?.name ?? appt.salon_name,
    salon_address: salon?.address ?? appt.salon_address,
    staff_name: staff?.full_name ?? appt.staff_name,
    services,
    payment,
    has_review: hasReview,
  };
}

function emitNotification(
  userId: number,
  appointmentId: number | null,
  type: NotificationItem["type"],
  title: string,
  body: string,
): void {
  const db = getMockDb();
  db.notifications.unshift({
    id: nextMockId(),
    user_id: userId,
    appointment_id: appointmentId,
    type,
    title,
    body,
    is_read: false,
    sent_at: new Date().toISOString(),
  });
}

function recordAudit(
  actor: User,
  action: string,
  targetType: string,
  targetId: number,
  details: Record<string, unknown> = {},
): AuditLog {
  const db = getMockDb();
  const log: AuditLog = {
    id: nextMockId(),
    actor_id: actor.id,
    actor_name: actor.full_name,
    action,
    target_type: targetType,
    target_id: targetId,
    details,
    created_at: new Date().toISOString(),
  };
  db.auditLogs.unshift(log);
  return log;
}

export const mockAdapter: AxiosAdapter = async (config) => {
  const db = getMockDb();
  const method = (config.method ?? "GET").toUpperCase();
  const { path, query } = parseUrlAndQuery(config);
  const body = parseBody(config.data);

  // ---------------- AUTH & DEVICES ----------------
  if (method === "POST" && path === "/auth/login/") {
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const found = db.users.find((u) => u.email.toLowerCase() === email && u.password === password);
    if (!found) makeHttpError(config, 401, "Invalid email or password.");
    if (!found.is_active) makeHttpError(config, 403, "Account is suspended.");
    found.last_login = new Date().toISOString();
    const access = buildToken(found.id, "access");
    const refresh = buildToken(found.id, "refresh");
    setMockSessionToken(access);
    return makeResponse(config, 200, { access, refresh, user: sanitizeUser(found) });
  }

  if (method === "POST" && path === "/auth/register/") {
    const email = String(body.email ?? "").trim().toLowerCase();
    const phone = String(body.phone ?? "").trim();
    const fullName = String(body.full_name ?? "").trim();
    const password = String(body.password ?? "");
    const role = normalizeRole(String(body.role ?? "CUSTOMER"));
    if (role === "ADMIN") makeHttpError(config, 400, "Admin self-registration is not allowed.");
    if (!email || !fullName || !password) makeHttpError(config, 400, "Missing required fields.");
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      makeHttpError(config, 400, { email: ["A user with this email already exists."] });
    }
    const newUser: User & { password: string } = {
      id: nextMockId(),
      full_name: fullName,
      email,
      phone,
      role,
      is_active: true,
      created_at: new Date().toISOString(),
      last_login: new Date().toISOString(),
      password,
    };
    db.users.push(newUser);
    const access = buildToken(newUser.id, "access");
    const refresh = buildToken(newUser.id, "refresh");
    setMockSessionToken(access);
    return makeResponse(config, 201, { access, refresh, user: sanitizeUser(newUser) });
  }

  if (method === "POST" && path === "/auth/refresh/") {
    const refresh = String(body.refresh ?? "");
    const userId = parseTokenUserId(refresh);
    const found = userId ? db.users.find((u) => u.id === userId && u.is_active) : undefined;
    if (!found) makeHttpError(config, 401, "Invalid or expired refresh token.");
    const access = buildToken(found.id, "access");
    const nextRefresh = buildToken(found.id, "refresh");
    setMockSessionToken(access);
    return makeResponse(config, 200, { access, refresh: nextRefresh });
  }

  if (path === "/auth/me/") {
    const user = requireUser(config);
    if (method === "GET") {
      return makeResponse(config, 200, user);
    }
    if (method === "PATCH") {
      const target = db.users.find((u) => u.id === user.id)!;
      if (typeof body.full_name === "string" && body.full_name.trim()) {
        target.full_name = body.full_name.trim();
      }
      if (typeof body.phone === "string" && body.phone.trim()) {
        target.phone = body.phone.trim();
      }
      return makeResponse(config, 200, sanitizeUser(target));
    }
  }

  if (path === "/auth/device-tokens/") {
    const user = requireUser(config);
    if (method === "POST") {
      const token = String(body.expo_push_token ?? "");
      const platform = (String(body.platform ?? "ANDROID").toUpperCase() === "IOS"
        ? "IOS"
        : "ANDROID") as "ANDROID" | "IOS";
      db.deviceTokens = db.deviceTokens.filter((dt) => dt.expo_push_token !== token);
      const created = {
        id: nextMockId(),
        user_id: user.id,
        expo_push_token: token,
        platform,
        created_at: new Date().toISOString(),
      };
      db.deviceTokens.push(created);
      return makeResponse(config, 201, created);
    }
    if (method === "DELETE") {
      const token = String(body.expo_push_token ?? query.get("expo_push_token") ?? "");
      db.deviceTokens = db.deviceTokens.filter(
        (dt) => !(dt.user_id === user.id && (!token || dt.expo_push_token === token)),
      );
      return makeResponse(config, 204, null);
    }
  }

  // ---------------- DISCOVERY & CUSTOMER ----------------
  if (method === "GET" && path === "/categories/") {
    return makeResponse(
      config,
      200,
      db.categories.filter((c) => c.is_active),
    );
  }

  if (method === "GET" && path === "/salons/") {
    const currentUser = getAuthenticatedUser(config);
    const search = query.get("search")?.trim().toLowerCase() ?? "";
    const city = query.get("city")?.trim().toLowerCase() ?? "";
    const genderType = query.get("gender_type")?.toUpperCase();
    const categoryId = query.get("category_id") ? Number(query.get("category_id")) : undefined;
    const minRating = query.get("min_rating") ? Number(query.get("min_rating")) : undefined;
    const minPrice = query.get("min_price") ? Number(query.get("min_price")) : undefined;
    const maxPrice = query.get("max_price") ? Number(query.get("max_price")) : undefined;
    const lat = query.get("lat") ? Number(query.get("lat")) : undefined;
    const lng = query.get("lng") ? Number(query.get("lng")) : undefined;
    const radiusKm = query.get("radius_km") ? Number(query.get("radius_km")) : undefined;

    let results = db.salons
      .filter((s) => s.status === "APPROVED")
      .map((s) => enrichSalon(s, currentUser?.id ?? null, lat, lng));

    if (search) {
      results = results.filter(
        (s) =>
          s.name.toLowerCase().includes(search) ||
          s.address.toLowerCase().includes(search) ||
          s.city.toLowerCase().includes(search),
      );
    }
    if (city) {
      results = results.filter((s) => s.city.toLowerCase() === city);
    }
    if (genderType && genderType !== "ALL") {
      results = results.filter((s) => s.gender_type === genderType);
    }
    if (categoryId) {
      const matchingSalonIds = new Set(
        db.services
          .filter((svc) => svc.is_active && svc.category_id === categoryId)
          .map((svc) => svc.salon_id),
      );
      results = results.filter((s) => matchingSalonIds.has(s.id));
    }
    if (minRating !== undefined) {
      results = results.filter((s) => toNumber(s.avg_rating) >= minRating);
    }
    if (minPrice !== undefined) {
      results = results.filter((s) => s.min_price !== undefined && toNumber(s.min_price) >= minPrice);
    }
    if (maxPrice !== undefined) {
      results = results.filter((s) => s.min_price !== undefined && toNumber(s.min_price) <= maxPrice);
    }
    if (lat !== undefined && lng !== undefined) {
      if (radiusKm !== undefined) {
        results = results.filter((s) => (s.distance_km ?? 999) <= radiusKm);
      }
      results.sort((a, b) => (a.distance_km ?? 999) - (b.distance_km ?? 999));
    }

    return makeResponse(config, 200, results);
  }

  const salonDetailMatch = path.match(/^\/salons\/(\d+)\/$/);
  if (method === "GET" && salonDetailMatch) {
    const currentUser = getAuthenticatedUser(config);
    const salonId = Number(salonDetailMatch[1]);
    const salon = db.salons.find((s) => s.id === salonId);
    if (!salon) makeHttpError(config, 404, "Salon not found.");

    const enriched = enrichSalon(salon, currentUser?.id ?? null);
    return makeResponse(config, 200, {
      ...enriched,
      operating_hours: db.operatingHours.filter((oh) => oh.salon_id === salonId),
      photos: db.salonPhotos.filter((p) => p.salon_id === salonId),
      services: db.services
        .filter((s) => s.salon_id === salonId && s.is_active)
        .map((svc) => ({
          ...svc,
          category_name: db.categories.find((c) => c.id === svc.category_id)?.name,
        })),
      staff: db.staffProfiles
        .filter((sp) => sp.salon_id === salonId && sp.is_active)
        .map((sp) => ({
          ...sp,
          portfolio_photos: db.staffPortfolioPhotos.filter((p) => p.staff_id === sp.id),
          shifts: db.staffShifts.filter((sh) => sh.staff_id === sp.id),
        })),
    });
  }

  const salonSlotsMatch = path.match(/^\/salons\/(\d+)\/slots\/$/);
  if (method === "GET" && salonSlotsMatch) {
    const salonId = Number(salonSlotsMatch[1]);
    const dateStr = query.get("date") ?? new Date().toISOString().slice(0, 10);
    const serviceIdsRaw = query.get("service_ids") ?? "";
    const serviceIds = serviceIdsRaw
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    const staffIdRaw = query.get("staff_id");
    const staffId = staffIdRaw ? Number(staffIdRaw) : undefined;
    return makeResponse(config, 200, generateSalonSlots(db, salonId, dateStr, serviceIds, staffId));
  }

  const salonReviewsMatch = path.match(/^\/salons\/(\d+)\/reviews\/$/);
  if (method === "GET" && salonReviewsMatch) {
    const salonId = Number(salonReviewsMatch[1]);
    return makeResponse(
      config,
      200,
      db.reviews
        .filter((r) => r.salon_id === salonId)
        .map((r) => ({ ...r, photos: db.reviewPhotos.filter((p) => p.review_id === r.id) })),
    );
  }

  if (path === "/favorites/") {
    const user = requireUser(config);
    if (method === "GET") {
      const favs = db.favorites
        .filter((f) => f.customer_id === user.id)
        .map((f) => {
          const salon = db.salons.find((s) => s.id === f.salon_id);
          return {
            ...f,
            salon: salon ? enrichSalon(salon, user.id) : undefined,
          };
        });
      return makeResponse(config, 200, favs);
    }
    if (method === "POST") {
      const salonId = Number(body.salon_id);
      if (!db.favorites.some((f) => f.customer_id === user.id && f.salon_id === salonId)) {
        db.favorites.push({
          customer_id: user.id,
          salon_id: salonId,
          created_at: new Date().toISOString(),
        });
      }
      return makeResponse(config, 201, { customer_id: user.id, salon_id: salonId });
    }
  }

  const favoriteDeleteMatch = path.match(/^\/favorites\/(\d+)\/$/);
  if (method === "DELETE" && favoriteDeleteMatch) {
    const user = requireUser(config);
    const salonId = Number(favoriteDeleteMatch[1]);
    db.favorites = db.favorites.filter(
      (f) => !(f.customer_id === user.id && f.salon_id === salonId),
    );
    return makeResponse(config, 204, null);
  }

  if (path === "/appointments/") {
    const user = requireUser(config);
    if (method === "GET") {
      const mine = db.appointments
        .filter((a) => a.customer_id === user.id)
        .map(hydrateAppointment)
        .sort((a, b) => new Date(b.start_datetime).getTime() - new Date(a.start_datetime).getTime());
      return makeResponse(config, 200, mine);
    }

    if (method === "POST") {
      const salonId = Number(body.salon_id);
      const serviceIds = (body.service_ids as number[]) ?? [];
      const anyStaff = Boolean(body.any_staff_requested);
      const startIso = String(body.start_datetime ?? "");
      const startDate = new Date(startIso);
      const dateStr = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(
        2,
        "0",
      )}-${String(startDate.getDate()).padStart(2, "0")}`;

      const services = db.services.filter((s) => s.salon_id === salonId && serviceIds.includes(s.id));
      if (services.length === 0) makeHttpError(config, 400, "Select at least one valid service.");

      const totalDuration = services.reduce((acc, s) => acc + s.duration_minutes, 0);
      const totalPrice = services.reduce((acc, s) => acc + toNumber(s.price), 0);
      const endIso = new Date(startDate.getTime() + totalDuration * 60 * 1000).toISOString();

      if (!anyStaff && (!body.staff_id || Number(body.staff_id) <= 0)) {
        makeHttpError(config, 400, "Please select a specialist or choose any available specialist.");
      }

      const requestedStaffId = anyStaff ? undefined : Number(body.staff_id);
      const slots = generateSalonSlots(db, salonId, dateStr, serviceIds, requestedStaffId);
      const matchingSlot = slots.find(
        (sl) => Math.abs(new Date(sl.start_datetime).getTime() - startDate.getTime()) < 60 * 1000,
      );

      if (!matchingSlot || !matchingSlot.available || matchingSlot.available_staff_ids.length === 0) {
        makeHttpError(config, 409, "Selected time slot is no longer available.");
      }

      const assignedStaffId = requestedStaffId ?? matchingSlot.available_staff_ids[0];
      const apptId = nextMockId();
      const confirmationCode = `BML-${apptId}`;
      const now = new Date().toISOString();

      const newItems = services.map((svc) => ({
        id: nextMockId(),
        appointment_id: apptId,
        service_id: svc.id,
        service_name: svc.name,
        price_at_booking: svc.price,
        duration_at_booking: svc.duration_minutes,
      }));
      db.appointmentServices.push(...newItems);

      const payment = {
        id: nextMockId(),
        appointment_id: apptId,
        amount: totalPrice,
        method: null,
        status: "UNPAID" as const,
        paid_at: null,
      };
      db.payments.push(payment);

      const newAppt: Appointment = {
        id: apptId,
        customer_id: user.id,
        salon_id: salonId,
        staff_id: assignedStaffId,
        confirmation_code: confirmationCode,
        start_datetime: startIso,
        end_datetime: endIso,
        status: "PENDING",
        any_staff_requested: anyStaff,
        total_duration_minutes: totalDuration,
        estimated_total_price: totalPrice,
        customer_note: body.customer_note ? String(body.customer_note) : null,
        cancellation_reason: null,
        cancelled_at: null,
        created_at: now,
        updated_at: now,
        services: newItems,
        payment,
      };
      db.appointments.unshift(newAppt);

      const staffProfile = db.staffProfiles.find((sp) => sp.id === assignedStaffId);
      if (staffProfile) {
        emitNotification(
          staffProfile.user_id,
          apptId,
          "REMINDER",
          "New Booking Request",
          `${user.full_name} requested ${confirmationCode}. Please confirm or decline.`,
        );
      }

      return makeResponse(config, 201, hydrateAppointment(newAppt));
    }
  }

  const voucherMatch = path.match(/^\/appointments\/(\d+)\/voucher\/$/);
  if (method === "GET" && voucherMatch) {
    requireUser(config);
    const apptId = Number(voucherMatch[1]);
    const appt = db.appointments.find((a) => a.id === apptId);
    if (!appt) makeHttpError(config, 404, "Appointment not found.");
    return makeResponse(config, 200, hydrateAppointment(appt));
  }

  const cancelMatch = path.match(/^\/appointments\/(\d+)\/cancel\/$/);
  if (method === "POST" && cancelMatch) {
    const user = requireUser(config);
    const apptId = Number(cancelMatch[1]);
    const appt = db.appointments.find((a) => a.id === apptId);
    if (!appt) makeHttpError(config, 404, "Appointment not found.");

    if (user.role === "CUSTOMER" && !canModifyAppointment(appt.start_datetime)) {
      makeHttpError(config, 400, "Cancellations require at least 2 hours notice.");
    }

    appt.status = "CANCELLED";
    appt.cancellation_reason = body.cancellation_reason ? String(body.cancellation_reason) : null;
    appt.cancelled_at = new Date().toISOString();
    appt.updated_at = appt.cancelled_at;
    emitNotification(
      appt.customer_id,
      appt.id,
      "CANCELLED",
      "Appointment Cancelled",
      `Appointment ${appt.confirmation_code} has been cancelled.`,
    );
    return makeResponse(config, 200, hydrateAppointment(appt));
  }

  const rescheduleMatch = path.match(/^\/appointments\/(\d+)\/reschedule\/$/);
  if (method === "POST" && rescheduleMatch) {
    const user = requireUser(config);
    const apptId = Number(rescheduleMatch[1]);
    const appt = db.appointments.find((a) => a.id === apptId);
    if (!appt) makeHttpError(config, 404, "Appointment not found.");

    if (user.role === "CUSTOMER" && !canModifyAppointment(appt.start_datetime)) {
      makeHttpError(config, 400, "Rescheduling requires at least 2 hours notice.");
    }

    const startIso = String(body.start_datetime ?? "");
    const startDate = new Date(startIso);
    const endIso = new Date(startDate.getTime() + appt.total_duration_minutes * 60 * 1000).toISOString();
    const anyStaff =
      body.any_staff_requested !== undefined
        ? Boolean(body.any_staff_requested)
        : appt.any_staff_requested;

    let staffId = body.staff_id ? Number(body.staff_id) : appt.staff_id;

    if (anyStaff && !body.staff_id) {
      const dateStr = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(
        2,
        "0",
      )}-${String(startDate.getDate()).padStart(2, "0")}`;
      const svcIds = db.appointmentServices
        .filter((item) => item.appointment_id === appt.id)
        .map((item) => item.service_id);
      const dbWithoutSelf = {
        ...db,
        appointments: db.appointments.filter((other) => other.id !== appt.id),
      };
      const slots = generateSalonSlots(dbWithoutSelf, appt.salon_id, dateStr, svcIds);
      const matchingSlot = slots.find(
        (sl) => Math.abs(new Date(sl.start_datetime).getTime() - startDate.getTime()) < 60 * 1000,
      );
      if (!matchingSlot || !matchingSlot.available || matchingSlot.available_staff_ids.length === 0) {
        makeHttpError(config, 409, "Requested reschedule slot is no longer available.");
      }
      staffId = matchingSlot.available_staff_ids[0];
    } else {
      const collision = db.appointments.some(
        (other) =>
          other.id !== appt.id &&
          other.staff_id === staffId &&
          ["PENDING", "CONFIRMED", "IN_PROGRESS"].includes(other.status) &&
          startDate.getTime() < new Date(other.end_datetime).getTime() &&
          new Date(endIso).getTime() > new Date(other.start_datetime).getTime(),
      );
      if (collision) {
        makeHttpError(config, 409, "Requested reschedule slot is no longer available.");
      }
    }

    appt.start_datetime = startIso;
    appt.end_datetime = endIso;
    appt.staff_id = staffId;
    appt.any_staff_requested = anyStaff;
    appt.updated_at = new Date().toISOString();
    return makeResponse(config, 200, hydrateAppointment(appt));
  }

  if (method === "POST" && path === "/reviews/") {
    const user = requireUser(config);
    const apptId = Number(body.appointment_id);
    const rating = Number(body.rating);
    const comment = String(body.comment ?? "").trim();
    const appt = db.appointments.find((a) => a.id === apptId && a.customer_id === user.id);
    if (!appt || appt.status !== "COMPLETED") {
      makeHttpError(config, 400, "Only completed appointments can be reviewed.");
    }
    if (db.reviews.some((r) => r.appointment_id === apptId)) {
      makeHttpError(config, 400, "Appointment has already been reviewed.");
    }
    const reviewId = nextMockId();
    const rawPhotos = body.photos ? (Array.isArray(body.photos) ? body.photos : [body.photos]) : [];
    const photos = rawPhotos.map((p, idx) => {
      const photo = {
        id: nextMockId(),
        review_id: reviewId,
        image_url: extractImageUri(p, `rev-${reviewId}-${idx}`),
      };
      db.reviewPhotos.push(photo);
      return photo;
    });
    const review = {
      id: reviewId,
      appointment_id: apptId,
      customer_id: user.id,
      customer_name: user.full_name,
      salon_id: appt.salon_id,
      staff_id: appt.staff_id,
      staff_name: db.staffProfiles.find((sp) => sp.id === appt.staff_id)?.full_name ?? null,
      rating,
      comment,
      created_at: new Date().toISOString(),
      photos,
    };
    db.reviews.unshift(review);
    return makeResponse(config, 201, review);
  }

  if (method === "GET" && path === "/notifications/") {
    const user = requireUser(config);
    return makeResponse(
      config,
      200,
      db.notifications.filter((n) => n.user_id === user.id),
    );
  }

  const notifReadMatch = path.match(/^\/notifications\/(\d+)\/read\/$/);
  if (method === "PATCH" && notifReadMatch) {
    const user = requireUser(config);
    const id = Number(notifReadMatch[1]);
    const item = db.notifications.find((n) => n.id === id && n.user_id === user.id);
    if (!item) makeHttpError(config, 404, "Notification not found.");
    item.is_read = true;
    return makeResponse(config, 200, item);
  }

  if (method === "POST" && path === "/notifications/read-all/") {
    const user = requireUser(config);
    for (const n of db.notifications) {
      if (n.user_id === user.id) n.is_read = true;
    }
    return makeResponse(config, 200, { ok: true });
  }

  // ---------------- STAFF PORTAL ----------------
  if (method === "POST" && path === "/staff/join-salon/") {
    const user = requireUser(config);
    const code = String(body.invite_code ?? "").trim().toUpperCase();
    const salon = db.salons.find((s) => s.invite_code?.toUpperCase() === code);
    if (!salon) {
      makeHttpError(config, 404, "Invalid salon invite code.");
    }
    let profile = db.staffProfiles.find((sp) => sp.user_id === user.id);
    if (!profile) {
      const salonServices = db.services.filter((s) => s.salon_id === salon.id).map((s) => s.id);
      profile = {
        id: nextMockId(),
        user_id: user.id,
        salon_id: salon.id,
        salon_name: salon.name,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        specialization: body.specialization ? String(body.specialization) : "Stylist",
        bio: body.bio ? String(body.bio) : null,
        avg_rating: 5.0,
        is_active: true,
        joined_at: new Date().toISOString().slice(0, 10),
        service_ids: salonServices,
      };
      db.staffProfiles.push(profile);
      for (let d = 0; d < 7; d++) {
        db.staffShifts.push({
          id: nextMockId(),
          staff_id: profile.id,
          day_of_week: d,
          start_time: "09:00",
          end_time: "19:00",
        });
      }
    }
    return makeResponse(config, 200, profile);
  }

  if (method === "GET" && path === "/staff/schedule/") {
    const user = requireUser(config);
    const staff = db.staffProfiles.find((sp) => sp.user_id === user.id);
    if (!staff) return makeResponse(config, 200, []);
    const from = query.get("from");
    const to = query.get("to");
    let items = db.appointments.filter((a) => a.staff_id === staff.id);
    if (from) items = items.filter((a) => a.start_datetime >= from);
    if (to) items = items.filter((a) => a.start_datetime <= to);
    return makeResponse(
      config,
      200,
      items
        .map(hydrateAppointment)
        .sort((a, b) => new Date(a.start_datetime).getTime() - new Date(b.start_datetime).getTime()),
    );
  }

  const staffApptStatusMatch = path.match(/^\/staff\/appointments\/(\d+)\/status\/$/);
  if (method === "PATCH" && staffApptStatusMatch) {
    requireUser(config);
    const apptId = Number(staffApptStatusMatch[1]);
    const appt = db.appointments.find((a) => a.id === apptId);
    if (!appt) makeHttpError(config, 404, "Appointment not found.");
    const nextStatus = String(body.status) as AppointmentStatus;
    appt.status = nextStatus;
    if (nextStatus === "CANCELLED") {
      appt.cancellation_reason = body.reason ? String(body.reason) : null;
      appt.cancelled_at = new Date().toISOString();
    }
    appt.updated_at = new Date().toISOString();
    emitNotification(
      appt.customer_id,
      appt.id,
      nextStatus === "CONFIRMED" ? "BOOKING_CONFIRMED" : "STATUS_CHANGED",
      `Appointment ${nextStatus}`,
      `Your booking ${appt.confirmation_code} is now ${nextStatus}.`,
    );
    return makeResponse(config, 200, hydrateAppointment(appt));
  }

  const staffApptPayMatch = path.match(/^\/staff\/appointments\/(\d+)\/payment\/$/);
  if (method === "PATCH" && staffApptPayMatch) {
    requireUser(config);
    const apptId = Number(staffApptPayMatch[1]);
    const appt = db.appointments.find((a) => a.id === apptId);
    if (!appt) makeHttpError(config, 404, "Appointment not found.");
    const methodVal = String(body.method ?? "CASH") as PaymentMethod;
    const pay = db.payments.find((p) => p.appointment_id === apptId);
    if (pay) {
      pay.method = methodVal;
      pay.status = "PAID";
      pay.paid_at = new Date().toISOString();
    }
    return makeResponse(config, 200, hydrateAppointment(appt));
  }

  if (path === "/staff/shifts/") {
    const user = requireUser(config);
    const staff = db.staffProfiles.find((sp) => sp.user_id === user.id);
    if (!staff) return makeResponse(config, 200, []);
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.staffShifts.filter((sh) => sh.staff_id === staff.id),
      );
    }
    if (method === "POST") {
      const shift = {
        id: nextMockId(),
        staff_id: staff.id,
        day_of_week: Number(body.day_of_week),
        start_time: String(body.start_time),
        end_time: String(body.end_time),
      };
      db.staffShifts.push(shift);
      return makeResponse(config, 201, shift);
    }
  }

  const staffShiftIdMatch = path.match(/^\/staff\/shifts\/(\d+)\/$/);
  if (staffShiftIdMatch) {
    requireUser(config);
    const id = Number(staffShiftIdMatch[1]);
    if (method === "PATCH") {
      const shift = db.staffShifts.find((s) => s.id === id);
      if (!shift) makeHttpError(config, 404, "Shift not found.");
      Object.assign(shift, body);
      return makeResponse(config, 200, shift);
    }
    if (method === "DELETE") {
      db.staffShifts = db.staffShifts.filter((s) => s.id !== id);
      return makeResponse(config, 204, null);
    }
  }

  if (path === "/staff/time-off/") {
    const user = requireUser(config);
    const staff = db.staffProfiles.find((sp) => sp.user_id === user.id);
    if (!staff) return makeResponse(config, 200, []);
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.staffTimeOff.filter((t) => t.staff_id === staff.id),
      );
    }
    if (method === "POST") {
      const created = {
        id: nextMockId(),
        staff_id: staff.id,
        start_datetime: String(body.start_datetime),
        end_datetime: String(body.end_datetime),
        type: String(body.type ?? "BREAK") as "BREAK" | "LUNCH" | "VACATION" | "DAY_OFF",
        reason: body.reason ? String(body.reason) : null,
      };
      db.staffTimeOff.push(created);
      return makeResponse(config, 201, created);
    }
  }

  const staffTimeOffDeleteMatch = path.match(/^\/staff\/time-off\/(\d+)\/$/);
  if (method === "DELETE" && staffTimeOffDeleteMatch) {
    requireUser(config);
    const id = Number(staffTimeOffDeleteMatch[1]);
    db.staffTimeOff = db.staffTimeOff.filter((t) => t.id !== id);
    return makeResponse(config, 204, null);
  }

  if (path === "/staff/portfolio-photos/") {
    const user = requireUser(config);
    const staff = db.staffProfiles.find((sp) => sp.user_id === user.id);
    if (!staff) return makeResponse(config, 200, []);
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.staffPortfolioPhotos.filter((p) => p.staff_id === staff.id),
      );
    }
    if (method === "POST") {
      const id = nextMockId();
      const created = {
        id,
        staff_id: staff.id,
        image_url: extractImageUri(body.image, `portfolio-${id}`),
        caption: body.caption ? String(body.caption) : null,
      };
      db.staffPortfolioPhotos.push(created);
      return makeResponse(config, 201, created);
    }
  }

  const staffPortfolioDeleteMatch = path.match(/^\/staff\/portfolio-photos\/(\d+)\/$/);
  if (method === "DELETE" && staffPortfolioDeleteMatch) {
    requireUser(config);
    const id = Number(staffPortfolioDeleteMatch[1]);
    db.staffPortfolioPhotos = db.staffPortfolioPhotos.filter((p) => p.id !== id);
    return makeResponse(config, 204, null);
  }

  // ---------------- OWNER PORTAL ----------------
  if (path === "/owner/salons/") {
    const user = requireUser(config);
    if (method === "GET") {
      const owned = db.salons
        .filter((s) => s.owner_id === user.id)
        .map((s) => ({
          ...enrichSalon(s, user.id),
          operating_hours: db.operatingHours.filter((oh) => oh.salon_id === s.id),
          photos: db.salonPhotos.filter((p) => p.salon_id === s.id),
        }));
      return makeResponse(config, 200, owned);
    }
    if (method === "POST") {
      const id = nextMockId();
      const created: Salon = {
        id,
        owner_id: user.id,
        reviewed_by: null,
        name: String(body.name ?? ""),
        description: body.description ? String(body.description) : null,
        gender_type: (String(body.gender_type ?? "UNISEX") as GenderType),
        address: String(body.address ?? ""),
        city: String(body.city ?? "Baku"),
        latitude: body.latitude !== undefined ? Number(body.latitude) : 40.3777,
        longitude: body.longitude !== undefined ? Number(body.longitude) : 49.8519,
        phone: String(body.phone ?? ""),
        email: String(body.email ?? ""),
        tax_id: String(body.tax_id ?? ""),
        registration_certificate_url: extractImageUri(
          body.registration_certificate ?? body.registration_certificate_url,
          `cert-${id}`,
        ),
        cover_photo_url: body.cover_photo
          ? extractImageUri(body.cover_photo, `cover-${id}`)
          : (body.cover_photo_url ? String(body.cover_photo_url) : null),
        status: "PENDING",
        admin_note: null,
        reviewed_at: null,
        avg_rating: 0,
        created_at: new Date().toISOString(),
        invite_code: `BML-SALON-${id}`,
      };
      db.salons.push(created);
      for (let d = 0; d < 7; d++) {
        db.operatingHours.push({
          id: nextMockId(),
          salon_id: id,
          day_of_week: d,
          open_time: "09:00",
          close_time: "20:00",
          is_closed: false,
        });
      }
      return makeResponse(config, 201, created);
    }
  }

  const ownerSalonMatch = path.match(/^\/owner\/salons\/(\d+)\/$/);
  if (method === "PATCH" && ownerSalonMatch) {
    requireUser(config);
    const salonId = Number(ownerSalonMatch[1]);
    const salon = db.salons.find((s) => s.id === salonId);
    if (!salon) makeHttpError(config, 404, "Salon not found.");
    if (salon.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");

    for (const key of [
      "name",
      "description",
      "gender_type",
      "address",
      "city",
      "phone",
      "email",
      "tax_id",
    ] as const) {
      if (body[key] !== undefined) {
        (salon as unknown as Record<string, unknown>)[key] = body[key];
      }
    }
    if (body.latitude !== undefined) salon.latitude = Number(body.latitude);
    if (body.longitude !== undefined) salon.longitude = Number(body.longitude);
    if (body.registration_certificate) {
      salon.registration_certificate_url = extractImageUri(body.registration_certificate, `cert-${salonId}`);
    }
    if (body.cover_photo) {
      salon.cover_photo_url = extractImageUri(body.cover_photo, `cover-${salonId}`);
    }
    if (salon.status === "CHANGES_REQUESTED" || salon.status === "REJECTED") {
      salon.status = "PENDING";
    }
    return makeResponse(config, 200, salon);
  }

  const ownerHoursMatch = path.match(/^\/owner\/salons\/(\d+)\/operating-hours\/$/);
  if (method === "PUT" && ownerHoursMatch) {
    requireUser(config);
    const salonId = Number(ownerHoursMatch[1]);
    const targetSalon = db.salons.find((s) => s.id === salonId);
    if (!targetSalon) makeHttpError(config, 404, "Salon not found.");
    if (targetSalon.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
    const incoming = (body.operating_hours as SalonOperatingHour[]) ?? [];
    db.operatingHours = db.operatingHours.filter((oh) => oh.salon_id !== salonId);
    const saved = incoming.map((item) => {
      const row = {
        id: nextMockId(),
        salon_id: salonId,
        day_of_week: Number(item.day_of_week),
        open_time: String(item.open_time),
        close_time: String(item.close_time),
        is_closed: Boolean(item.is_closed),
      };
      db.operatingHours.push(row);
      return row;
    });
    return makeResponse(config, 200, saved);
  }

  const ownerPhotosMatch = path.match(/^\/owner\/salons\/(\d+)\/photos\/$/);
  if (method === "POST" && ownerPhotosMatch) {
    requireUser(config);
    const salonId = Number(ownerPhotosMatch[1]);
    const targetSalon = db.salons.find((s) => s.id === salonId);
    if (targetSalon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
    const id = nextMockId();
    const photo = {
      id,
      salon_id: salonId,
      image_url: extractImageUri(body.image, `salon-photo-${id}`),
      uploaded_at: new Date().toISOString(),
    };
    db.salonPhotos.push(photo);
    return makeResponse(config, 201, photo);
  }

  const ownerPhotoDeleteMatch = path.match(/^\/owner\/salons\/(\d+)\/photos\/(\d+)\/$/);
  if (method === "DELETE" && ownerPhotoDeleteMatch) {
    requireUser(config);
    const salonId = Number(ownerPhotoDeleteMatch[1]);
    const targetSalon = db.salons.find((s) => s.id === salonId);
    if (targetSalon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
    const photoId = Number(ownerPhotoDeleteMatch[2]);
    db.salonPhotos = db.salonPhotos.filter((p) => p.id !== photoId);
    return makeResponse(config, 204, null);
  }

  const ownerInviteMatch = path.match(/^\/owner\/salons\/(\d+)\/invite-code\/$/);
  if (method === "POST" && ownerInviteMatch) {
    requireUser(config);
    const salonId = Number(ownerInviteMatch[1]);
    const salon = db.salons.find((s) => s.id === salonId);
    if (!salon) makeHttpError(config, 404, "Salon not found.");
    if (salon.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
    const nextCode = `BML-${salonId}-${String(nextMockId()).slice(-3)}`;
    salon.invite_code = nextCode;
    return makeResponse(config, 200, { invite_code: nextCode });
  }

  const ownerServicesMatch = path.match(/^\/owner\/salons\/(\d+)\/services\/$/);
  if (ownerServicesMatch) {
    requireUser(config);
    const salonId = Number(ownerServicesMatch[1]);
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.services.filter((s) => s.salon_id === salonId),
      );
    }
    if (method === "POST") {
      const salon = db.salons.find((s) => s.id === salonId);
      if (salon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
      const created = {
        id: nextMockId(),
        salon_id: salonId,
        category_id: Number(body.category_id),
        name: String(body.name ?? ""),
        description: body.description ? String(body.description) : null,
        gender_applicability: (String(body.gender_applicability ?? "ALL") as "MEN" | "WOMEN" | "ALL"),
        price: Number(body.price),
        duration_minutes: Number(body.duration_minutes),
        is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
      };
      db.services.push(created);
      return makeResponse(config, 201, created);
    }
  }

  const ownerServiceIdMatch = path.match(/^\/owner\/salons\/(\d+)\/services\/(\d+)\/$/);
  if (ownerServiceIdMatch) {
    requireUser(config);
    const salonId = Number(ownerServiceIdMatch[1]);
    const salon = db.salons.find((s) => s.id === salonId);
    if (salon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
    const serviceId = Number(ownerServiceIdMatch[2]);
    if (method === "PATCH") {
      const svc = db.services.find((s) => s.id === serviceId);
      if (!svc) makeHttpError(config, 404, "Service not found.");
      Object.assign(svc, body);
      return makeResponse(config, 200, svc);
    }
    if (method === "DELETE") {
      db.services = db.services.filter((s) => s.id !== serviceId);
      return makeResponse(config, 204, null);
    }
  }

  const ownerStaffMatch = path.match(/^\/owner\/salons\/(\d+)\/staff\/$/);
  if (ownerStaffMatch) {
    requireUser(config);
    const salonId = Number(ownerStaffMatch[1]);
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.staffProfiles
          .filter((sp) => sp.salon_id === salonId)
          .map((sp) => ({
            ...sp,
            shifts: db.staffShifts.filter((sh) => sh.staff_id === sp.id),
          })),
      );
    }
    if (method === "POST") {
      const salon = db.salons.find((s) => s.id === salonId);
      if (salon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
      const email = String(body.email ?? "").trim().toLowerCase();
      let user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user) {
        user = {
          id: nextMockId(),
          full_name: String(body.full_name ?? "Salon Specialist"),
          email: email || `staff.${nextMockId()}@bookmylook.az`,
          phone: String(body.phone ?? "+994500000000"),
          role: "STAFF",
          is_active: true,
          created_at: new Date().toISOString(),
          last_login: null,
          password: "Password123!",
        };
        db.users.push(user);
      }
      const profile: StaffProfile = {
        id: nextMockId(),
        user_id: user.id,
        salon_id: salonId,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        specialization: String(body.specialization ?? "Stylist"),
        bio: body.bio ? String(body.bio) : null,
        avg_rating: 5.0,
        is_active: true,
        joined_at: new Date().toISOString().slice(0, 10),
        service_ids: (body.service_ids as number[]) ?? [],
      };
      db.staffProfiles.push(profile);
      return makeResponse(config, 201, profile);
    }
  }

  const ownerStaffIdMatch = path.match(/^\/owner\/salons\/(\d+)\/staff\/(\d+)\/$/);
  if (ownerStaffIdMatch) {
    requireUser(config);
    const salonId = Number(ownerStaffIdMatch[1]);
    const salon = db.salons.find((s) => s.id === salonId);
    if (salon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
    const staffId = Number(ownerStaffIdMatch[2]);
    if (method === "PATCH") {
      const sp = db.staffProfiles.find((p) => p.id === staffId);
      if (!sp) makeHttpError(config, 404, "Staff member not found.");
      Object.assign(sp, body);
      return makeResponse(config, 200, sp);
    }
    if (method === "DELETE") {
      db.staffProfiles = db.staffProfiles.filter((p) => p.id !== staffId);
      return makeResponse(config, 204, null);
    }
  }

  const ownerStaffShiftMatch = path.match(/^\/owner\/salons\/(\d+)\/staff\/(\d+)\/shifts\/$/);
  if (ownerStaffShiftMatch) {
    requireUser(config);
    const salonId = Number(ownerStaffShiftMatch[1]);
    const staffId = Number(ownerStaffShiftMatch[2]);
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.staffShifts.filter((s) => s.staff_id === staffId),
      );
    }
    if (method === "POST") {
      const salon = db.salons.find((s) => s.id === salonId);
      if (salon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
      const created = {
        id: nextMockId(),
        staff_id: staffId,
        day_of_week: Number(body.day_of_week),
        start_time: String(body.start_time),
        end_time: String(body.end_time),
      };
      db.staffShifts.push(created);
      return makeResponse(config, 201, created);
    }
  }

  const ownerStaffTimeOffMatch = path.match(/^\/owner\/salons\/(\d+)\/staff\/(\d+)\/time-off\/$/);
  if (ownerStaffTimeOffMatch) {
    requireUser(config);
    const staffId = Number(ownerStaffTimeOffMatch[2]);
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.staffTimeOff.filter((item) => item.staff_id === staffId),
      );
    }
    if (method === "POST") {
      const salonId = Number(ownerStaffTimeOffMatch[1]);
      const salon = db.salons.find((s) => s.id === salonId);
      if (salon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
      const created = {
        id: nextMockId(),
        staff_id: staffId,
        start_datetime: String(body.start_datetime),
        end_datetime: String(body.end_datetime),
        type: String(body.type ?? "BREAK") as "BREAK" | "LUNCH" | "VACATION" | "DAY_OFF",
        reason: body.reason ? String(body.reason) : null,
      };
      db.staffTimeOff.push(created);
      return makeResponse(config, 201, created);
    }
  }

  const ownerApptsMatch = path.match(/^\/owner\/salons\/(\d+)\/appointments\/$/);
  if (method === "GET" && ownerApptsMatch) {
    requireUser(config);
    const salonId = Number(ownerApptsMatch[1]);
    const staffId = query.get("staff_id") ? Number(query.get("staff_id")) : undefined;
    const statusFilter = query.get("status")?.toUpperCase();
    let list = db.appointments.filter((a) => a.salon_id === salonId);
    if (staffId) list = list.filter((a) => a.staff_id === staffId);
    if (statusFilter && statusFilter !== "ALL") list = list.filter((a) => a.status === statusFilter);
    return makeResponse(config, 200, list.map(hydrateAppointment));
  }

  const ownerApptStatusMatch = path.match(/^\/owner\/salons\/(\d+)\/appointments\/(\d+)\/status\/$/);
  if (method === "PATCH" && ownerApptStatusMatch) {
    requireUser(config);
    const salonId = Number(ownerApptStatusMatch[1]);
    const salon = db.salons.find((s) => s.id === salonId);
    if (salon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
    const apptId = Number(ownerApptStatusMatch[2]);
    const appt = db.appointments.find((a) => a.id === apptId);
    if (!appt) makeHttpError(config, 404, "Appointment not found.");
    const nextStatus = String(body.status) as AppointmentStatus;
    appt.status = nextStatus;
    if (nextStatus === "CANCELLED") {
      appt.cancellation_reason = body.reason ? String(body.reason) : null;
      appt.cancelled_at = new Date().toISOString();
    }
    appt.updated_at = new Date().toISOString();
    emitNotification(
      appt.customer_id,
      appt.id,
      nextStatus === "CONFIRMED" ? "BOOKING_CONFIRMED" : "STATUS_CHANGED",
      `Appointment ${nextStatus}`,
      `Your booking ${appt.confirmation_code} is now ${nextStatus}.`,
    );
    return makeResponse(config, 200, hydrateAppointment(appt));
  }

  const ownerApptPaymentMatch = path.match(/^\/owner\/salons\/(\d+)\/appointments\/(\d+)\/payment\/$/);
  if (method === "PATCH" && ownerApptPaymentMatch) {
    requireUser(config);
    const salonId = Number(ownerApptPaymentMatch[1]);
    const salon = db.salons.find((s) => s.id === salonId);
    if (salon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
    const apptId = Number(ownerApptPaymentMatch[2]);
    const appt = db.appointments.find((a) => a.id === apptId);
    if (!appt) makeHttpError(config, 404, "Appointment not found.");
    const pay = db.payments.find((p) => p.appointment_id === apptId);
    if (pay) {
      pay.method = String(body.method ?? "CASH") as PaymentMethod;
      pay.status = "PAID";
      pay.paid_at = new Date().toISOString();
    }
    return makeResponse(config, 200, hydrateAppointment(appt));
  }

  const ownerAnalyticsMatch = path.match(/^\/owner\/salons\/(\d+)\/analytics\/$/);
  if (method === "GET" && ownerAnalyticsMatch) {
    requireUser(config);
    const salonId = Number(ownerAnalyticsMatch[1]);
    const period = query.get("period") === "monthly" ? "monthly" : "daily";
    const appts = db.appointments.filter((a) => a.salon_id === salonId).map(hydrateAppointment);

    const statusBreakdown: Record<AppointmentStatus, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
      NO_SHOW: 0,
    };

    let totalRevenue = 0;
    let paidRevenue = 0;
    let unpaidRevenue = 0;
    const hourCounts = new Map<string, number>();

    for (const a of appts) {
      statusBreakdown[a.status] += 1;
      const amount = toNumber(a.estimated_total_price);
      if (a.status !== "CANCELLED" && a.status !== "NO_SHOW") {
        totalRevenue += amount;
        if (a.payment?.status === "PAID") {
          paidRevenue += amount;
        } else {
          unpaidRevenue += amount;
        }
      }
      const hourLabel = `${String(new Date(a.start_datetime).getHours()).padStart(2, "0")}:00`;
      hourCounts.set(hourLabel, (hourCounts.get(hourLabel) ?? 0) + 1);
    }

    const peakHours = Array.from(hourCounts.entries())
      .map(([hour, count]) => ({ hour, count }))
      .sort((a, b) => a.hour.localeCompare(b.hour));

    const topStaff = db.staffProfiles
      .filter((sp) => sp.salon_id === salonId)
      .map((sp) => {
        const staffAppts = appts.filter((a) => a.staff_id === sp.id && a.status === "COMPLETED");
        const rev = staffAppts.reduce((acc, a) => acc + toNumber(a.estimated_total_price), 0);
        return {
          staff_id: sp.id,
          full_name: sp.full_name,
          completed_count: staffAppts.length,
          revenue: rev,
          avg_rating: sp.avg_rating,
        };
      })
      .sort((a, b) => toNumber(b.revenue) - toNumber(a.revenue));

    const analytics: OwnerAnalytics = {
      period,
      total_revenue: totalRevenue,
      paid_revenue: paidRevenue,
      unpaid_revenue: unpaidRevenue,
      total_appointments: appts.length,
      status_breakdown: statusBreakdown,
      revenue_series:
        period === "daily"
          ? [
              { label: "Mon", revenue: Math.round(totalRevenue * 0.25), appointments: 2 },
              { label: "Tue", revenue: Math.round(totalRevenue * 0.35), appointments: 3 },
              { label: "Wed", revenue: Math.round(totalRevenue * 0.4), appointments: appts.length },
            ]
          : [
              { label: "Oct", revenue: 1420, appointments: 38 },
              { label: "Nov", revenue: 1890, appointments: 49 },
              { label: "Dec", revenue: totalRevenue + 640, appointments: appts.length + 14 },
            ],
      peak_hours: peakHours.length > 0 ? peakHours : [{ hour: "14:00", count: 1 }],
      top_staff: topStaff,
    };

    return makeResponse(config, 200, analytics);
  }

  // ---------------- ADMIN PORTAL ----------------
  if (method === "GET" && path === "/admin/salons/") {
    requireUser(config);
    const status = query.get("status")?.toUpperCase();
    const list =
      status && status !== "ALL" ? db.salons.filter((s) => s.status === status) : db.salons;
    return makeResponse(config, 200, list);
  }

  const adminSalonReviewMatch = path.match(/^\/admin\/salons\/(\d+)\/review\/$/);
  if (method === "PATCH" && adminSalonReviewMatch) {
    const actor = requireUser(config);
    const salonId = Number(adminSalonReviewMatch[1]);
    const salon = db.salons.find((s) => s.id === salonId);
    if (!salon) makeHttpError(config, 404, "Salon not found.");

    const nextStatus = String(body.status) as SalonStatus;
    const note = typeof body.admin_note === "string" ? body.admin_note.trim() : "";

    if ((nextStatus === "REJECTED" || nextStatus === "CHANGES_REQUESTED") && !note) {
      makeHttpError(config, 400, {
        admin_note: ["Admin note is required when rejecting or requesting changes."],
      });
    }

    salon.status = nextStatus;
    salon.admin_note = note || null;
    salon.reviewed_by = actor.id;
    salon.reviewed_at = new Date().toISOString();
    recordAudit(actor, `SALON_${nextStatus}`, "SALON", salon.id, { admin_note: note });
    return makeResponse(config, 200, salon);
  }

  if (method === "GET" && path === "/admin/users/") {
    requireUser(config);
    return makeResponse(
      config,
      200,
      db.users.map((u) => sanitizeUser(u)),
    );
  }

  const adminUserModMatch = path.match(/^\/admin\/users\/(\d+)\/moderate\/$/);
  if (method === "PATCH" && adminUserModMatch) {
    const actor = requireUser(config);
    const userId = Number(adminUserModMatch[1]);
    const target = db.users.find((u) => u.id === userId);
    if (!target) makeHttpError(config, 404, "User not found.");
    target.is_active = Boolean(body.is_active);
    recordAudit(
      actor,
      target.is_active ? "USER_REACTIVATED" : "USER_SUSPENDED",
      "USER",
      target.id,
      { reason: body.reason ?? "" },
    );
    return makeResponse(config, 200, sanitizeUser(target));
  }

  if (method === "GET" && path === "/admin/audit-logs/") {
    requireUser(config);
    return makeResponse(config, 200, db.auditLogs);
  }

  if (path === "/admin/categories/") {
    const actor = requireUser(config);
    if (method === "GET") return makeResponse(config, 200, db.categories);
    if (method === "POST") {
      const cat = {
        id: nextMockId(),
        name: String(body.name ?? ""),
        description: body.description ? String(body.description) : null,
        is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
      };
      db.categories.push(cat);
      recordAudit(actor, "CATEGORY_CREATED", "CATEGORY", cat.id, { name: cat.name });
      return makeResponse(config, 201, cat);
    }
  }

  const adminCatIdMatch = path.match(/^\/admin\/categories\/(\d+)\/$/);
  if (adminCatIdMatch) {
    const actor = requireUser(config);
    const id = Number(adminCatIdMatch[1]);
    if (method === "PATCH") {
      const cat = db.categories.find((c) => c.id === id);
      if (!cat) makeHttpError(config, 404, "Category not found.");
      Object.assign(cat, body);
      recordAudit(actor, "CATEGORY_UPDATED", "CATEGORY", id, body);
      return makeResponse(config, 200, cat);
    }
    if (method === "DELETE") {
      db.categories = db.categories.filter((c) => c.id !== id);
      recordAudit(actor, "CATEGORY_DELETED", "CATEGORY", id);
      return makeResponse(config, 204, null);
    }
  }

  makeHttpError(config, 404, `Mock route not implemented: ${method} ${path}`);
};
