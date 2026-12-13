import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import type {
  Appointment,
  AuditLog,
  NotificationItem,
  Salon,
  SalonOperatingHour,
  StaffProfile,
  User,
} from "@/types/models";
import type { AppointmentStatus, GenderType, PaymentMethod, SalonStatus } from "@/types/enums";
import { canModifyAppointment, toNumber } from "@/utils/booking";
import { toDateKey } from "@/utils/format";
import { haversineKm } from "@/utils/maps";
import { normalizeRole } from "@/utils/role";
import { getMockDb, nextMockId } from "./db";
import type { MockDbState } from "./seed";
import { generateSalonSlots } from "./slots";

let fallbackSessionToken: string | null = null;

const ALLOWED_STATUS_TRANSITIONS: Record<string, readonly AppointmentStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["IN_PROGRESS", "COMPLETED", "NO_SHOW"],
  IN_PROGRESS: ["COMPLETED", "NO_SHOW"],
};

const PAYMENT_SETTLEMENT_STATUSES = new Set<AppointmentStatus>([
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
]);

const YYYY_MM_DD_RE = /^\d{4}-\d{2}-\d{2}$/;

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

function sanitizeUser(user: User & { password?: string }): User {
  const { password: _pw, staff_profile: _sp, ...clean } = user;
  return clean;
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

function getSalonMinPrice(db: MockDbState, salonId: number): number | undefined {
  const active = db.services.filter((s) => s.salon_id === salonId && s.is_active);
  return active.length > 0 ? Math.min(...active.map((s) => toNumber(s.price))) : undefined;
}

function serializeSalonListItem(salon: Salon, lat?: number, lng?: number) {
  const distanceKm =
    lat !== undefined && lng !== undefined && salon.latitude !== null && salon.longitude !== null
      ? haversineKm(lat, lng, toNumber(salon.latitude), toNumber(salon.longitude))
      : null;

  return {
    id: salon.id,
    name: salon.name,
    description: salon.description ?? "",
    gender_type: salon.gender_type,
    address: salon.address,
    city: salon.city,
    latitude: salon.latitude,
    longitude: salon.longitude,
    phone: salon.phone,
    email: salon.email,
    cover_photo_url: salon.cover_photo_url,
    status: salon.status,
    avg_rating: salon.avg_rating,
    distance_km: distanceKm,
    created_at: salon.created_at,
  };
}

function serializeOwnerSalon(salon: Salon) {
  return {
    id: salon.id,
    owner_id: salon.owner_id,
    name: salon.name,
    description: salon.description ?? "",
    gender_type: salon.gender_type,
    address: salon.address,
    city: salon.city,
    latitude: salon.latitude,
    longitude: salon.longitude,
    phone: salon.phone,
    email: salon.email,
    tax_id: salon.tax_id,
    registration_certificate_url: salon.registration_certificate_url,
    cover_photo_url: salon.cover_photo_url,
    status: salon.status,
    admin_note: salon.admin_note,
    reviewed_at: salon.reviewed_at,
    avg_rating: salon.avg_rating,
    created_at: salon.created_at,
  };
}

function serializeAdminSalon(db: MockDbState, salon: Salon) {
  const owner = db.users.find((u) => u.id === salon.owner_id);
  return {
    ...serializeOwnerSalon(salon),
    owner_email: owner?.email ?? salon.email,
    reviewed_by_id: salon.reviewed_by,
  };
}

function toWireTimeSeconds(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

function serializeAppointmentWire(
  db: MockDbState,
  appt: Appointment,
  includeCustomer = false,
) {
  const customer = db.users.find((u) => u.id === appt.customer_id);
  const salon = db.salons.find((s) => s.id === appt.salon_id);
  const staff = db.staffProfiles.find((sp) => sp.id === appt.staff_id);
  const items = db.appointmentServices
    .filter((item) => item.appointment_id === appt.id)
    .map((item) => ({
      id: item.id,
      service_id: item.service_id,
      service_name: item.service_name,
      price_at_booking: item.price_at_booking,
      duration_at_booking: item.duration_at_booking,
    }));
  const payment = db.payments.find((p) => p.appointment_id === appt.id);

  const base = {
    id: appt.id,
    confirmation_code: appt.confirmation_code,
    customer_id: appt.customer_id,
    salon_id: appt.salon_id,
    salon_name: salon?.name ?? appt.salon_name,
    staff_id: appt.staff_id,
    staff_name: staff?.full_name ?? appt.staff_name ?? null,
    start_datetime: appt.start_datetime,
    end_datetime: appt.end_datetime,
    status: appt.status,
    any_staff_requested: appt.any_staff_requested,
    total_duration_minutes: appt.total_duration_minutes,
    estimated_total_price: appt.estimated_total_price,
    customer_note: appt.customer_note ?? "",
    cancellation_reason: appt.cancellation_reason ?? "",
    cancelled_at: appt.cancelled_at,
    created_at: appt.created_at,
    updated_at: appt.updated_at,
    appointment_services: items,
    payment: payment
      ? {
          id: payment.id,
          amount: payment.amount,
          method: payment.method,
          status: payment.status,
          paid_at: payment.paid_at,
        }
      : null,
  };

  if (includeCustomer) {
    return {
      ...base,
      customer_name: customer?.full_name ?? appt.customer_name,
      customer_phone: customer?.phone ?? appt.customer_phone,
    };
  }
  return base;
}

function serializeVoucherWire(db: MockDbState, appt: Appointment) {
  const customer = db.users.find((u) => u.id === appt.customer_id);
  const salon = db.salons.find((s) => s.id === appt.salon_id);
  const staff = db.staffProfiles.find((sp) => sp.id === appt.staff_id);
  const items = db.appointmentServices
    .filter((item) => item.appointment_id === appt.id)
    .map((item) => ({
      id: item.id,
      service_id: item.service_id,
      service_name: item.service_name,
      price_at_booking: item.price_at_booking,
      duration_at_booking: item.duration_at_booking,
    }));
  const payment = db.payments.find((p) => p.appointment_id === appt.id);

  return {
    appointment_id: appt.id,
    confirmation_code: appt.confirmation_code,
    status: appt.status,
    any_staff_requested: appt.any_staff_requested,
    start_datetime: appt.start_datetime,
    end_datetime: appt.end_datetime,
    total_duration_minutes: appt.total_duration_minutes,
    estimated_total_price: appt.estimated_total_price,
    customer_note: appt.customer_note ?? "",
    customer: {
      id: appt.customer_id,
      full_name: customer?.full_name ?? appt.customer_name ?? "",
      phone: customer?.phone ?? appt.customer_phone ?? "",
    },
    salon: {
      id: appt.salon_id,
      name: salon?.name ?? appt.salon_name ?? "",
      address: salon?.address ?? appt.salon_address ?? "",
      city: salon?.city ?? "Baku",
      phone: salon?.phone ?? "",
    },
    staff: staff
      ? {
          id: staff.id,
          full_name: staff.full_name,
          specialization: staff.specialization,
        }
      : null,
    appointment_services: items,
    payment: payment
      ? {
          id: payment.id,
          amount: payment.amount,
          method: payment.method,
          status: payment.status,
          paid_at: payment.paid_at,
        }
      : null,
  };
}

function assertStaffOrSalonOwner(
  config: InternalAxiosRequestConfig,
  db: MockDbState,
  actor: User,
  salonId: number,
): void {
  const salon = db.salons.find((s) => s.id === salonId);
  if (!salon) {
    makeHttpError(config, 404, "Salon not found.");
  }
  const isOwner = actor.role === "OWNER" && salon.owner_id === actor.id;
  const isStaffMember =
    (actor.role === "STAFF" || actor.role === "OWNER") &&
    db.staffProfiles.some((sp) => sp.user_id === actor.id && sp.salon_id === salonId && sp.is_active);
  if (!isOwner && !isStaffMember) {
    makeHttpError(config, 403, "You do not have permission to manage appointments for this salon.");
  }
  if (salon.status === "SUSPENDED") {
    makeHttpError(config, 403, "Salon is suspended.");
  }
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
    actor_email: actor.email,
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
    if (role !== "CUSTOMER" && role !== "OWNER") {
      makeHttpError(config, 400, {
        role: ["Self-registration is only allowed for CUSTOMER or OWNER roles."],
      });
    }
    if (!email || !fullName || !password || !phone) {
      makeHttpError(config, 400, "Missing required fields.");
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      makeHttpError(config, 400, { email: ["A user with this email already exists."] });
    }
    if (db.users.some((u) => u.phone === phone)) {
      makeHttpError(config, 400, { phone: ["A user with this phone number already exists."] });
    }
    const newUser: User & { password: string } = {
      id: nextMockId(),
      full_name: fullName,
      email,
      phone,
      role,
      is_active: true,
      created_at: new Date().toISOString(),
      last_login: null,
      password,
    };
    db.users.push(newUser);
    return makeResponse(config, 201, sanitizeUser(newUser));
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
      const platform =
        String(body.platform ?? "ANDROID").toUpperCase() === "IOS" ? "IOS" : "ANDROID";
      db.deviceTokens = db.deviceTokens.filter((dt) => dt.expo_push_token !== token);
      const created = {
        id: nextMockId(),
        user_id: user.id,
        expo_push_token: token,
        platform: platform as "ANDROID" | "IOS",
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

    let matching = db.salons.filter((s) => s.status === "APPROVED");

    if (search) {
      matching = matching.filter(
        (s) =>
          s.name.toLowerCase().includes(search) ||
          s.address.toLowerCase().includes(search) ||
          s.city.toLowerCase().includes(search),
      );
    }
    if (city) {
      matching = matching.filter((s) => s.city.toLowerCase() === city);
    }
    if (genderType && genderType !== "ALL") {
      matching = matching.filter((s) => s.gender_type === genderType);
    }
    if (categoryId) {
      const matchingSalonIds = new Set(
        db.services
          .filter((svc) => svc.is_active && svc.category_id === categoryId)
          .map((svc) => svc.salon_id),
      );
      matching = matching.filter((s) => matchingSalonIds.has(s.id));
    }
    if (minRating !== undefined) {
      matching = matching.filter((s) => toNumber(s.avg_rating) >= minRating);
    }
    if (minPrice !== undefined) {
      matching = matching.filter((s) => {
        const minP = getSalonMinPrice(db, s.id);
        return minP !== undefined && minP >= minPrice;
      });
    }
    if (maxPrice !== undefined) {
      matching = matching.filter((s) => {
        const minP = getSalonMinPrice(db, s.id);
        return minP !== undefined && minP <= maxPrice;
      });
    }

    let wireList = matching.map((s) => serializeSalonListItem(s, lat, lng));
    if (lat !== undefined && lng !== undefined) {
      if (radiusKm !== undefined) {
        wireList = wireList.filter((s) => (s.distance_km ?? 999) <= radiusKm);
      }
      wireList.sort((a, b) => (a.distance_km ?? 999) - (b.distance_km ?? 999));
    }

    return makeResponse(config, 200, wireList);
  }

  const salonDetailMatch = path.match(/^\/salons\/(\d+)\/$/);
  if (method === "GET" && salonDetailMatch) {
    const salonId = Number(salonDetailMatch[1]);
    const salon = db.salons.find((s) => s.id === salonId && s.status === "APPROVED");
    if (!salon) makeHttpError(config, 404, "Salon not found.");

    const salonReviews = db.reviews
      .filter((r) => r.salon_id === salonId)
      .map((r) => ({
        ...r,
        photos: db.reviewPhotos
          .filter((p) => p.review_id === r.id)
          .map((p) => ({ id: p.id, image_url: p.image_url })),
      }));

    return makeResponse(config, 200, {
      id: salon.id,
      name: salon.name,
      description: salon.description ?? "",
      gender_type: salon.gender_type,
      address: salon.address,
      city: salon.city,
      latitude: salon.latitude,
      longitude: salon.longitude,
      phone: salon.phone,
      email: salon.email,
      cover_photo_url: salon.cover_photo_url,
      status: salon.status,
      avg_rating: salon.avg_rating,
      created_at: salon.created_at,
      operating_hours: db.operatingHours
        .filter((oh) => oh.salon_id === salonId)
        .map((oh) => ({
          id: oh.id,
          day_of_week: oh.day_of_week,
          open_time: toWireTimeSeconds(oh.open_time),
          close_time: toWireTimeSeconds(oh.close_time),
          is_closed: oh.is_closed,
        })),
      photos: db.salonPhotos
        .filter((p) => p.salon_id === salonId)
        .map((p) => ({ id: p.id, image_url: p.image_url, uploaded_at: p.uploaded_at })),
      services: db.services
        .filter((s) => s.salon_id === salonId && s.is_active)
        .map((svc) => ({
          id: svc.id,
          category_id: svc.category_id,
          category_name: db.categories.find((c) => c.id === svc.category_id)?.name,
          name: svc.name,
          description: svc.description ?? "",
          gender_applicability: svc.gender_applicability,
          price: svc.price,
          duration_minutes: svc.duration_minutes,
          is_active: svc.is_active,
        })),
      staff_profiles: db.staffProfiles
        .filter((sp) => sp.salon_id === salonId && sp.is_active)
        .map((sp) => ({
          id: sp.id,
          user_id: sp.user_id,
          full_name: sp.full_name,
          specialization: sp.specialization,
          bio: sp.bio ?? "",
          avg_rating: sp.avg_rating,
          joined_at: sp.joined_at,
          service_ids: sp.service_ids,
          portfolio_photos: db.staffPortfolioPhotos
            .filter((p) => p.staff_id === sp.id)
            .map((p) => ({ id: p.id, image_url: p.image_url, caption: p.caption ?? "" })),
        })),
      reviews: salonReviews.slice(0, 10),
      review_count: salonReviews.length,
    });
  }

  const salonSlotsMatch = path.match(/^\/salons\/(\d+)\/slots\/$/);
  if (method === "GET" && salonSlotsMatch) {
    const salonId = Number(salonSlotsMatch[1]);
    const dateStr = query.get("date") ?? toDateKey(new Date());
    const serviceIdsRaw = query.get("service_ids") ?? "";
    const serviceIds = serviceIdsRaw
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
    const staffIdRaw = query.get("staff_id");
    const staffId = staffIdRaw ? Number(staffIdRaw) : undefined;
    const rawSlots = generateSalonSlots(db, salonId, dateStr, serviceIds, staffId);
    return makeResponse(
      config,
      200,
      rawSlots
        .filter((sl) => sl.available_staff_ids.length > 0)
        .map((sl) => ({
          start_datetime: sl.start_datetime,
          end_datetime: sl.end_datetime,
          available_staff_ids: sl.available_staff_ids,
        })),
    );
  }

  const salonReviewsMatch = path.match(/^\/salons\/(\d+)\/reviews\/$/);
  if (method === "GET" && salonReviewsMatch) {
    const salonId = Number(salonReviewsMatch[1]);
    return makeResponse(
      config,
      200,
      db.reviews
        .filter((r) => r.salon_id === salonId)
        .map((r) => ({
          ...r,
          photos: db.reviewPhotos
            .filter((p) => p.review_id === r.id)
            .map((p) => ({ id: p.id, image_url: p.image_url })),
        })),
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
            id: f.salon_id,
            salon_id: f.salon_id,
            salon: salon ? serializeSalonListItem(salon) : undefined,
            created_at: f.created_at,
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
      const salon = db.salons.find((s) => s.id === salonId);
      return makeResponse(config, 201, {
        id: salonId,
        salon_id: salonId,
        salon: salon ? serializeSalonListItem(salon) : undefined,
        created_at: new Date().toISOString(),
      });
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
        .sort((a, b) => new Date(b.start_datetime).getTime() - new Date(a.start_datetime).getTime())
        .map((a) => serializeAppointmentWire(db, a));
      return makeResponse(config, 200, mine);
    }

    if (method === "POST") {
      const salonId = Number(body.salon_id);
      const serviceIds = (body.service_ids as number[]) ?? [];
      const requestedStaffId =
        body.staff_id !== undefined && body.staff_id !== null && Number(body.staff_id) > 0
          ? Number(body.staff_id)
          : undefined;
      const anyStaff = requestedStaffId === undefined;
      const startIso = String(body.start_datetime ?? "");
      const startDate = new Date(startIso);
      const dateStr = toDateKey(startDate);

      const services = db.services.filter(
        (s) => s.salon_id === salonId && serviceIds.includes(s.id) && s.is_active,
      );
      if (services.length === 0) makeHttpError(config, 400, "Select at least one valid service.");

      const totalDuration = services.reduce((acc, s) => acc + s.duration_minutes, 0);
      const totalPrice = services.reduce((acc, s) => acc + toNumber(s.price), 0);
      const endIso = new Date(startDate.getTime() + totalDuration * 60 * 1000).toISOString();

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

      return makeResponse(config, 201, serializeAppointmentWire(db, newAppt));
    }
  }

  const voucherMatch = path.match(/^\/appointments\/(\d+)\/voucher\/$/);
  if (method === "GET" && voucherMatch) {
    requireUser(config);
    const apptId = Number(voucherMatch[1]);
    const appt = db.appointments.find((a) => a.id === apptId);
    if (!appt) makeHttpError(config, 404, "Appointment not found.");
    return makeResponse(config, 200, serializeVoucherWire(db, appt));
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
    return makeResponse(config, 200, serializeAppointmentWire(db, appt));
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

    const startIso = String(body.new_start_datetime ?? body.start_datetime ?? "");
    const startDate = new Date(startIso);
    const endIso = new Date(startDate.getTime() + appt.total_duration_minutes * 60 * 1000).toISOString();
    const explicitStaffId =
      body.staff_id !== undefined && body.staff_id !== null && Number(body.staff_id) > 0
        ? Number(body.staff_id)
        : null;
    const anyStaff = explicitStaffId !== null ? false : appt.any_staff_requested;

    let staffId = explicitStaffId ?? appt.staff_id;

    if (explicitStaffId === null && appt.any_staff_requested) {
      const dateStr = toDateKey(startDate);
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
    return makeResponse(config, 200, serializeAppointmentWire(db, appt));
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
    const rawInput = body.review_photos ?? body.photos;
    const rawPhotos = rawInput ? (Array.isArray(rawInput) ? rawInput : [rawInput]) : [];
    const photos = rawPhotos.map((p, idx) => {
      const photo = {
        id: nextMockId(),
        review_id: reviewId,
        image_url: extractImageUri(p, `rev-${reviewId}-${idx}`),
      };
      db.reviewPhotos.push(photo);
      return { id: photo.id, image_url: photo.image_url };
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
    db.reviews.unshift({
      ...review,
      photos: db.reviewPhotos.filter((p) => p.review_id === reviewId),
    });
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
    let updatedCount = 0;
    for (const n of db.notifications) {
      if (n.user_id === user.id && !n.is_read) {
        n.is_read = true;
        updatedCount += 1;
      }
    }
    return makeResponse(config, 200, { updated_count: updatedCount });
  }

  // ---------------- STAFF PORTAL ----------------
  if (method === "GET" && path === "/staff/schedule/") {
    const user = requireUser(config);
    const staff = db.staffProfiles.find((sp) => sp.user_id === user.id && sp.is_active);
    if (!staff) {
      makeHttpError(config, 404, "No active staff profile found for this user.");
    }

    const from = query.get("from")?.trim();
    const to = query.get("to")?.trim();
    if (from && !YYYY_MM_DD_RE.test(from)) {
      makeHttpError(config, 400, { from: ["from must be in YYYY-MM-DD format."] });
    }
    if (to && !YYYY_MM_DD_RE.test(to)) {
      makeHttpError(config, 400, { to: ["to must be in YYYY-MM-DD format."] });
    }
    if (from && to && from > to) {
      makeHttpError(config, 400, { to: ["to date must be on or after from date."] });
    }

    let items = db.appointments.filter((a) => a.staff_id === staff.id);
    if (from) items = items.filter((a) => toDateKey(new Date(a.start_datetime)) >= from);
    if (to) items = items.filter((a) => toDateKey(new Date(a.start_datetime)) <= to);
    return makeResponse(
      config,
      200,
      items
        .sort((a, b) => new Date(a.start_datetime).getTime() - new Date(b.start_datetime).getTime())
        .map((a) => serializeAppointmentWire(db, a, true)),
    );
  }

  const staffApptStatusMatch = path.match(/^\/staff\/appointments\/(\d+)\/status\/$/);
  if (method === "PATCH" && staffApptStatusMatch) {
    const actor = requireUser(config);
    const apptId = Number(staffApptStatusMatch[1]);
    const appt = db.appointments.find((a) => a.id === apptId);
    if (!appt) makeHttpError(config, 404, "Appointment not found.");
    assertStaffOrSalonOwner(config, db, actor, appt.salon_id);

    const nextStatus = String(body.status ?? "").trim().toUpperCase() as AppointmentStatus;
    const allowedTargets = ALLOWED_STATUS_TRANSITIONS[appt.status] ?? [];
    if (!allowedTargets.includes(nextStatus)) {
      makeHttpError(config, 400, {
        status: [`Cannot transition appointment from ${appt.status} to ${nextStatus}.`],
      });
    }

    appt.status = nextStatus;
    if (nextStatus === "CANCELLED") {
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
    return makeResponse(config, 200, serializeAppointmentWire(db, appt, true));
  }

  const staffApptPayMatch = path.match(/^\/staff\/appointments\/(\d+)\/payment\/$/);
  if (method === "PATCH" && staffApptPayMatch) {
    const actor = requireUser(config);
    const apptId = Number(staffApptPayMatch[1]);
    const appt = db.appointments.find((a) => a.id === apptId);
    if (!appt) makeHttpError(config, 404, "Appointment not found.");
    assertStaffOrSalonOwner(config, db, actor, appt.salon_id);

    if (!PAYMENT_SETTLEMENT_STATUSES.has(appt.status)) {
      makeHttpError(config, 400, {
        status: [`Cannot settle payment for appointment with status ${appt.status}.`],
      });
    }

    const methodVal = String(body.method ?? "CASH").toUpperCase() as PaymentMethod;
    let pay = db.payments.find((p) => p.appointment_id === apptId);
    if (!pay) {
      pay = {
        id: nextMockId(),
        appointment_id: apptId,
        amount: appt.estimated_total_price,
        method: methodVal,
        status: "PAID",
        paid_at: new Date().toISOString(),
      };
      db.payments.push(pay);
    } else {
      if (pay.status === "PAID") {
        makeHttpError(config, 400, { status: ["Payment has already been marked as PAID."] });
      }
      pay.method = methodVal;
      pay.status = "PAID";
      pay.paid_at = new Date().toISOString();
    }

    return makeResponse(config, 200, {
      id: pay.id,
      appointment_id: pay.appointment_id,
      amount: pay.amount,
      method: pay.method,
      status: pay.status,
      paid_at: pay.paid_at,
    });
  }

  if (path === "/staff/shifts/") {
    const user = requireUser(config);
    const staff = db.staffProfiles.find((sp) => sp.user_id === user.id && sp.is_active);
    if (!staff) makeHttpError(config, 404, "No active staff profile found for this user.");
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.staffShifts
          .filter((sh) => sh.staff_id === staff.id)
          .map((sh) => ({
            id: sh.id,
            day_of_week: sh.day_of_week,
            start_time: toWireTimeSeconds(sh.start_time),
            end_time: toWireTimeSeconds(sh.end_time),
          })),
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
      return makeResponse(config, 201, {
        id: shift.id,
        day_of_week: shift.day_of_week,
        start_time: toWireTimeSeconds(shift.start_time),
        end_time: toWireTimeSeconds(shift.end_time),
      });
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
      return makeResponse(config, 200, {
        id: shift.id,
        day_of_week: shift.day_of_week,
        start_time: toWireTimeSeconds(shift.start_time),
        end_time: toWireTimeSeconds(shift.end_time),
      });
    }
    if (method === "DELETE") {
      db.staffShifts = db.staffShifts.filter((s) => s.id !== id);
      return makeResponse(config, 204, null);
    }
  }

  if (path === "/staff/time-off/") {
    const user = requireUser(config);
    const staff = db.staffProfiles.find((sp) => sp.user_id === user.id && sp.is_active);
    if (!staff) makeHttpError(config, 404, "No active staff profile found for this user.");
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.staffTimeOff
          .filter((t) => t.staff_id === staff.id)
          .map((t) => ({
            id: t.id,
            start_datetime: t.start_datetime,
            end_datetime: t.end_datetime,
            type: t.type,
            reason: t.reason ?? "",
          })),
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
      return makeResponse(config, 201, {
        id: created.id,
        start_datetime: created.start_datetime,
        end_datetime: created.end_datetime,
        type: created.type,
        reason: created.reason ?? "",
      });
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
    const staff = db.staffProfiles.find((sp) => sp.user_id === user.id && sp.is_active);
    if (!staff) makeHttpError(config, 404, "No active staff profile found for this user.");
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.staffPortfolioPhotos
          .filter((p) => p.staff_id === staff.id)
          .map((p) => ({ id: p.id, image_url: p.image_url, caption: p.caption ?? "" })),
      );
    }
    if (method === "POST") {
      const id = nextMockId();
      const created = {
        id,
        staff_id: staff.id,
        image_url: extractImageUri(body.image ?? body.image_url, `portfolio-${id}`),
        caption: body.caption ? String(body.caption) : null,
      };
      db.staffPortfolioPhotos.push(created);
      return makeResponse(config, 201, {
        id: created.id,
        image_url: created.image_url,
        caption: created.caption ?? "",
      });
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
        .map(serializeOwnerSalon);
      return makeResponse(config, 200, owned);
    }
    if (method === "POST") {
      const lat = body.latitude !== undefined && body.latitude !== "" ? Number(body.latitude) : NaN;
      const lng = body.longitude !== undefined && body.longitude !== "" ? Number(body.longitude) : NaN;
      if (!Number.isFinite(lat)) {
        makeHttpError(config, 400, { latitude: ["A valid number is required."] });
      }
      if (!Number.isFinite(lng)) {
        makeHttpError(config, 400, { longitude: ["A valid number is required."] });
      }

      const id = nextMockId();
      const created: Salon = {
        id,
        owner_id: user.id,
        reviewed_by: null,
        name: String(body.name ?? ""),
        description: body.description ? String(body.description) : null,
        gender_type: String(body.gender_type ?? "UNISEX") as GenderType,
        address: String(body.address ?? ""),
        city: String(body.city ?? "Baku"),
        latitude: lat,
        longitude: lng,
        phone: String(body.phone ?? ""),
        email: String(body.email ?? ""),
        tax_id: String(body.tax_id ?? ""),
        registration_certificate_url: extractImageUri(
          body.registration_certificate ?? body.registration_certificate_url,
          `cert-${id}`,
        ),
        cover_photo_url: body.cover_photo
          ? extractImageUri(body.cover_photo, `cover-${id}`)
          : body.cover_photo_url
            ? String(body.cover_photo_url)
            : null,
        status: "PENDING",
        admin_note: null,
        reviewed_at: null,
        avg_rating: 0,
        created_at: new Date().toISOString(),
      };
      db.salons.push(created);
      return makeResponse(config, 201, serializeOwnerSalon(created));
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
    if (salon.status === "CHANGES_REQUESTED") {
      salon.status = "PENDING";
    }
    return makeResponse(config, 200, serializeOwnerSalon(salon));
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
      const isClosed = Boolean(item.is_closed);
      const row = {
        id: nextMockId(),
        salon_id: salonId,
        day_of_week: Number(item.day_of_week),
        open_time: isClosed ? "00:00" : String(item.open_time ?? "09:00"),
        close_time: isClosed ? "00:00" : String(item.close_time ?? "20:00"),
        is_closed: isClosed,
      };
      db.operatingHours.push(row);
      return {
        id: row.id,
        day_of_week: row.day_of_week,
        open_time: toWireTimeSeconds(row.open_time),
        close_time: toWireTimeSeconds(row.close_time),
        is_closed: row.is_closed,
      };
    });
    return makeResponse(config, 200, saved);
  }

  const ownerPhotosMatch = path.match(/^\/owner\/salons\/(\d+)\/photos\/$/);
  if (ownerPhotosMatch) {
    requireUser(config);
    const salonId = Number(ownerPhotosMatch[1]);
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.salonPhotos
          .filter((p) => p.salon_id === salonId)
          .map((p) => ({ id: p.id, image_url: p.image_url, uploaded_at: p.uploaded_at })),
      );
    }
    if (method === "POST") {
      const targetSalon = db.salons.find((s) => s.id === salonId);
      if (targetSalon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
      const id = nextMockId();
      const photo = {
        id,
        salon_id: salonId,
        image_url: extractImageUri(body.image ?? body.image_url, `salon-photo-${id}`),
        uploaded_at: new Date().toISOString(),
      };
      db.salonPhotos.push(photo);
      return makeResponse(config, 201, {
        id: photo.id,
        image_url: photo.image_url,
        uploaded_at: photo.uploaded_at,
      });
    }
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
        category_name: db.categories.find((c) => c.id === Number(body.category_id))?.name,
        name: String(body.name ?? ""),
        description: body.description ? String(body.description) : "",
        gender_applicability: String(body.gender_applicability ?? "ALL") as "MEN" | "WOMEN" | "ALL",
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
    const actor = requireUser(config);
    const salonId = Number(ownerStaffMatch[1]);
    if (method === "GET") {
      return makeResponse(
        config,
        200,
        db.staffProfiles
          .filter((sp) => sp.salon_id === salonId)
          .map((sp) => ({
            id: sp.id,
            user_id: sp.user_id,
            full_name: sp.full_name,
            email: sp.email,
            phone: sp.phone,
            role: db.users.find((u) => u.id === sp.user_id)?.role ?? "STAFF",
            specialization: sp.specialization,
            bio: sp.bio ?? "",
            avg_rating: sp.avg_rating,
            is_active: sp.is_active,
            joined_at: sp.joined_at,
            service_ids: sp.service_ids,
          })),
      );
    }
    if (method === "POST") {
      const salon = db.salons.find((s) => s.id === salonId);
      if (salon?.status === "SUSPENDED") makeHttpError(config, 403, "Salon is suspended.");
      const email = String(body.email ?? "").trim().toLowerCase();
      const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
      const phone = typeof body.phone === "string" ? body.phone.trim() : "";
      const password = typeof body.password === "string" ? body.password : "";

      let targetUser = db.users.find((u) => u.email.toLowerCase() === email);
      if (targetUser) {
        const isEligible =
          targetUser.role === "STAFF" ||
          (targetUser.id === actor.id && targetUser.role === "OWNER");
        if (!isEligible) {
          makeHttpError(config, 400, {
            email: ["Only STAFF accounts or your own OWNER account can be linked as stylist."],
          });
        }
      } else {
        if (!email || !fullName || !phone || password.length < 8) {
          makeHttpError(config, 400, {
            password: [
              "full_name, phone, and a password (min 8 chars) are required to create a new staff account.",
            ],
          });
        }
        targetUser = {
          id: nextMockId(),
          full_name: fullName,
          email,
          phone,
          role: "STAFF",
          is_active: true,
          created_at: new Date().toISOString(),
          last_login: null,
          password,
        };
        db.users.push(targetUser);
      }

      const existing = db.staffProfiles.find(
        (sp) => sp.user_id === targetUser!.id && sp.salon_id === salonId,
      );
      if (existing) {
        makeHttpError(config, 409, "User is already assigned to this salon.");
      }

      const profile: StaffProfile = {
        id: nextMockId(),
        user_id: targetUser.id,
        salon_id: salonId,
        salon_name: salon?.name,
        full_name: targetUser.full_name,
        email: targetUser.email,
        phone: targetUser.phone,
        specialization: String(body.specialization ?? ""),
        bio: body.bio ? String(body.bio) : null,
        avg_rating: 0,
        is_active: true,
        joined_at: new Date().toISOString(),
        service_ids: Array.isArray(body.service_ids) ? (body.service_ids as number[]) : [],
      };
      db.staffProfiles.push(profile);
      return makeResponse(config, 201, {
        id: profile.id,
        user_id: profile.user_id,
        full_name: profile.full_name,
        email: profile.email,
        phone: profile.phone,
        role: targetUser.role,
        specialization: profile.specialization,
        bio: profile.bio ?? "",
        avg_rating: profile.avg_rating,
        is_active: profile.is_active,
        joined_at: profile.joined_at,
        service_ids: profile.service_ids,
      });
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
      return makeResponse(config, 200, {
        id: sp.id,
        user_id: sp.user_id,
        full_name: sp.full_name,
        email: sp.email,
        phone: sp.phone,
        role: db.users.find((u) => u.id === sp.user_id)?.role ?? "STAFF",
        specialization: sp.specialization,
        bio: sp.bio ?? "",
        avg_rating: sp.avg_rating,
        is_active: sp.is_active,
        joined_at: sp.joined_at,
        service_ids: sp.service_ids,
      });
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
        db.staffShifts
          .filter((s) => s.staff_id === staffId)
          .map((s) => ({
            id: s.id,
            day_of_week: s.day_of_week,
            start_time: toWireTimeSeconds(s.start_time),
            end_time: toWireTimeSeconds(s.end_time),
          })),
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
      return makeResponse(config, 201, {
        id: created.id,
        day_of_week: created.day_of_week,
        start_time: toWireTimeSeconds(created.start_time),
        end_time: toWireTimeSeconds(created.end_time),
      });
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
        db.staffTimeOff
          .filter((item) => item.staff_id === staffId)
          .map((item) => ({
            id: item.id,
            start_datetime: item.start_datetime,
            end_datetime: item.end_datetime,
            type: item.type,
            reason: item.reason ?? "",
          })),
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
      return makeResponse(config, 201, {
        id: created.id,
        start_datetime: created.start_datetime,
        end_datetime: created.end_datetime,
        type: created.type,
        reason: created.reason ?? "",
      });
    }
  }

  const ownerAnalyticsMatch = path.match(/^\/owner\/salons\/(\d+)\/analytics\/$/);
  if (method === "GET" && ownerAnalyticsMatch) {
    requireUser(config);
    const salonId = Number(ownerAnalyticsMatch[1]);
    const period = query.get("period") === "monthly" ? "monthly" : "daily";
    const appts = db.appointments.filter((a) => a.salon_id === salonId);

    const volumeByStatus: Record<AppointmentStatus, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
      NO_SHOW: 0,
    };

    let totalRevenue = 0;
    const hourCounts = new Map<number, number>();
    const seriesBuckets = new Map<string, { revenue: number; appointment_count: number }>();

    for (const a of appts) {
      volumeByStatus[a.status] += 1;
      const pay = db.payments.find((p) => p.appointment_id === a.id);
      const isPaidCompleted = a.status === "COMPLETED" && pay?.status === "PAID";
      const amount = pay ? toNumber(pay.amount) : toNumber(a.estimated_total_price);

      if (isPaidCompleted) {
        totalRevenue += amount;
        const dt = new Date(a.start_datetime);
        const bucketKey =
          period === "daily" ? toDateKey(dt) : toDateKey(dt).slice(0, 7);
        const existing = seriesBuckets.get(bucketKey) ?? { revenue: 0, appointment_count: 0 };
        existing.revenue += amount;
        existing.appointment_count += 1;
        seriesBuckets.set(bucketKey, existing);
      }

      if (a.status !== "CANCELLED" && a.status !== "NO_SHOW") {
        const hourNum = new Date(a.start_datetime).getHours();
        hourCounts.set(hourNum, (hourCounts.get(hourNum) ?? 0) + 1);
      }
    }

    const peakHours = Array.from(hourCounts.entries())
      .map(([hour, appointment_count]) => ({ hour, appointment_count }))
      .sort((a, b) => b.appointment_count - a.appointment_count || a.hour - b.hour);

    const topStaff = db.staffProfiles
      .filter((sp) => sp.salon_id === salonId)
      .map((sp) => {
        const nonCancelled = appts.filter(
          (a) => a.staff_id === sp.id && a.status !== "CANCELLED" && a.status !== "NO_SHOW",
        );
        const completed = nonCancelled.filter((a) => a.status === "COMPLETED");
        const rev = completed.reduce((acc, a) => {
          const pay = db.payments.find((p) => p.appointment_id === a.id);
          return pay?.status === "PAID" ? acc + toNumber(pay.amount) : acc;
        }, 0);
        return {
          staff_id: sp.id,
          full_name: sp.full_name,
          appointment_count: nonCancelled.length,
          completed_count: completed.length,
          revenue: rev.toFixed(2),
        };
      })
      .sort((a, b) => toNumber(b.revenue) - toNumber(a.revenue));

    const revenueSeries = Array.from(seriesBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([bucket, val]) => ({
        period: bucket,
        revenue: val.revenue.toFixed(2),
        appointment_count: val.appointment_count,
      }));

    return makeResponse(config, 200, {
      period,
      total_revenue: totalRevenue.toFixed(2),
      revenue_series: revenueSeries,
      volume_by_status: volumeByStatus,
      peak_hours: peakHours,
      top_staff: topStaff,
    });
  }

  // ---------------- ADMIN PORTAL ----------------
  if (method === "GET" && path === "/admin/salons/") {
    requireUser(config);
    const status = query.get("status")?.toUpperCase();
    const list =
      status && status !== "ALL" ? db.salons.filter((s) => s.status === status) : db.salons;
    return makeResponse(
      config,
      200,
      list.map((s) => serializeAdminSalon(db, s)),
    );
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
    return makeResponse(config, 200, serializeAdminSalon(db, salon));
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
    return makeResponse(
      config,
      200,
      db.auditLogs.map((l) => {
        const actor = db.users.find((u) => u.id === l.actor_id);
        return {
          id: l.id,
          actor_id: l.actor_id,
          actor_email: l.actor_email ?? actor?.email ?? "",
          action: l.action,
          target_type: l.target_type,
          target_id: l.target_id,
          details: l.details,
          created_at: l.created_at,
        };
      }),
    );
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

  const aiSalonSummaryMatch = path.match(/^\/ai\/salons\/(\d+)\/review-summary\/$/);
  if (method === "GET" && aiSalonSummaryMatch) {
    const salonId = Number(aiSalonSummaryMatch[1]);
    const salon = db.salons.find((s) => s.id === salonId && s.status === "APPROVED");
    if (!salon) makeHttpError(config, 404, "Salon not found.");

    const existing = db.salonReviewSummaries.find((s) => s.salon_id === salonId);
    if (!existing) {
      return makeResponse(config, 200, {
        salon_id: salonId,
        summary_text: null,
        top_positives: [],
        top_complaints: [],
        positive_percent: null,
        review_count: 0,
        updated_at: null,
      });
    }
    return makeResponse(config, 200, existing);
  }

  if (method === "GET" && path === "/ai/admin/flagged-reviews/") {
    const actor = requireUser(config);
    if (normalizeRole(actor.role) !== "ADMIN") {
      makeHttpError(config, 403, "Admin role required.");
    }
    const statusParam = (query.get("status") ?? "PENDING_REVIEW").trim().toUpperCase();
    if (!["PENDING_REVIEW", "OK", "HIDDEN", "ALL"].includes(statusParam)) {
      makeHttpError(config, 400, {
        status: ["status must be PENDING_REVIEW, OK, HIDDEN, or ALL."],
      });
    }
    const filtered =
      statusParam === "ALL"
        ? db.flaggedReviews
        : db.flaggedReviews.filter((item) => item.moderation_status === statusParam);
    return makeResponse(config, 200, filtered);
  }

  const aiModerateReviewMatch = path.match(/^\/ai\/admin\/flagged-reviews\/(\d+)\/$/);
  if (method === "PATCH" && aiModerateReviewMatch) {
    const actor = requireUser(config);
    if (normalizeRole(actor.role) !== "ADMIN") {
      makeHttpError(config, 403, "Admin role required.");
    }
    const reviewId = Number(aiModerateReviewMatch[1]);
    const item = db.flaggedReviews.find((r) => r.review_id === reviewId);
    if (!item) makeHttpError(config, 404, "Review analysis not found.");

    const nextStatus = String(body.moderation_status ?? "").toUpperCase();
    if (nextStatus !== "OK" && nextStatus !== "HIDDEN") {
      makeHttpError(config, 400, {
        moderation_status: ["moderation_status must be OK or HIDDEN."],
      });
    }
    const prevStatus = item.moderation_status;
    item.moderation_status = nextStatus;
    item.moderated_at = new Date().toISOString();
    recordAudit(actor, "REVIEW_MODERATED", "REVIEW", reviewId, {
      from: prevStatus,
      to: nextStatus,
      note: typeof body.note === "string" ? body.note : "",
    });
    return makeResponse(config, 200, item);
  }

  makeHttpError(config, 404, `Mock route not implemented: ${method} ${path}`);
};
