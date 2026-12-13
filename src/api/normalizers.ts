import { API_ORIGIN } from "@/api/client";
import type {
  AppointmentStatus,
  ReviewModerationStatus,
  ReviewSentiment,
} from "@/types/enums";
import type {
  Appointment,
  AppointmentServiceItem,
  AuditLog,
  Favorite,
  FlaggedReview,
  OwnerAnalytics,
  Payment,
  Review,
  Salon,
  SalonOperatingHour,
  SalonPhoto,
  SalonReviewSummary,
  Service,
  StaffPortfolioPhoto,
  StaffProfile,
  StaffShift,
  TimeSlot,
} from "@/types/models";
import { toNumber } from "@/utils/booking";

const ALL_APPOINTMENT_STATUSES: AppointmentStatus[] = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

/** Resolves relative Django `/media/...` paths against API_ORIGIN while leaving absolute/local URIs intact. */
export function normalizeMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^(local:\/\/|https?:\/\/|file:|content:|data:)/i.test(trimmed)) {
    return trimmed;
  }
  const cleanOrigin = API_ORIGIN.replace(/\/+$/, "");
  const cleanPath = trimmed.replace(/^\/+/, "");
  return cleanOrigin ? `${cleanOrigin}/${cleanPath}` : `/${cleanPath}`;
}

/** Trims Django TimeField strings ("HH:mm:ss" -> "HH:mm"). */
export function trimTimeHHmm(value: string | null | undefined, fallback = "09:00"): string {
  if (!value) return fallback;
  const trimmed = String(value).trim();
  if (!trimmed) return fallback;
  const match = trimmed.match(/^(\d{2}:\d{2})/);
  return match ? match[1] : trimmed;
}

/**
 * Extracts wall-clock HH:mm for Baku booking slots.
 * Preserves explicit timezone offsets (e.g. +04:00) without host-TZ drift and converts UTC `Z` stamps to Asia/Baku.
 */
export function extractSlotTimeHHmm(iso: string | null | undefined): string {
  if (!iso) return "";
  const trimmed = String(iso).trim();
  if (!trimmed) return "";

  const explicitOffsetMatch = trimmed.match(
    /T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(?:[+-]\d{2}:?\d{2})$/,
  );
  if (explicitOffsetMatch) {
    return explicitOffsetMatch[1];
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    try {
      const formatted = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Baku",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(parsed);
      if (/^\d{2}:\d{2}$/.test(formatted)) {
        return formatted.startsWith("24:") ? `00:${formatted.slice(3)}` : formatted;
      }
    } catch {
      // Fallback below
    }
  }

  const naiveMatch = trimmed.match(/T(\d{2}:\d{2})/);
  return naiveMatch ? naiveMatch[1] : "";
}

export function normalizeSlot(raw: Record<string, unknown>): TimeSlot {
  const startDatetime = String(raw.start_datetime ?? "");
  const endDatetime = String(raw.end_datetime ?? "");
  const staffIds = Array.isArray(raw.available_staff_ids)
    ? raw.available_staff_ids.map((id) => Number(id)).filter((id) => Number.isFinite(id))
    : [];

  return {
    start_datetime: startDatetime,
    end_datetime: endDatetime,
    start_time:
      typeof raw.start_time === "string" && raw.start_time.trim()
        ? trimTimeHHmm(raw.start_time)
        : extractSlotTimeHHmm(startDatetime),
    end_time:
      typeof raw.end_time === "string" && raw.end_time.trim()
        ? trimTimeHHmm(raw.end_time)
        : extractSlotTimeHHmm(endDatetime),
    available_staff_ids: staffIds,
    available: typeof raw.available === "boolean" ? raw.available : staffIds.length > 0,
  };
}

export function normalizeOperatingHour(
  raw: Record<string, unknown>,
  fallbackSalonId = 0,
): SalonOperatingHour {
  return {
    id: Number(raw.id ?? 0),
    salon_id: Number(raw.salon_id ?? fallbackSalonId),
    day_of_week: Number(raw.day_of_week ?? 0),
    open_time: trimTimeHHmm(raw.open_time as string | null | undefined, "09:00"),
    close_time: trimTimeHHmm(raw.close_time as string | null | undefined, "20:00"),
    is_closed: Boolean(raw.is_closed),
  };
}

export function normalizeSalonPhoto(raw: Record<string, unknown>, fallbackSalonId = 0): SalonPhoto {
  return {
    id: Number(raw.id ?? 0),
    salon_id: Number(raw.salon_id ?? fallbackSalonId),
    image_url: normalizeMediaUrl(raw.image_url as string | null | undefined) ?? "",
    uploaded_at: String(raw.uploaded_at ?? ""),
  };
}

export function normalizeService(raw: Record<string, unknown>, fallbackSalonId = 0): Service {
  return {
    ...(raw as unknown as Service),
    id: Number(raw.id ?? 0),
    salon_id: Number(raw.salon_id ?? fallbackSalonId),
    category_id: Number(raw.category_id ?? 0),
    is_active: raw.is_active !== undefined ? Boolean(raw.is_active) : true,
  };
}

export function normalizePortfolioPhoto(
  raw: Record<string, unknown>,
  fallbackStaffId = 0,
): StaffPortfolioPhoto {
  return {
    id: Number(raw.id ?? 0),
    staff_id: Number(raw.staff_id ?? fallbackStaffId),
    image_url: normalizeMediaUrl(raw.image_url as string | null | undefined) ?? "",
    caption: typeof raw.caption === "string" ? raw.caption : null,
  };
}

export function normalizeShift(raw: Record<string, unknown>, fallbackStaffId = 0): StaffShift {
  return {
    id: Number(raw.id ?? 0),
    staff_id: Number(raw.staff_id ?? fallbackStaffId),
    day_of_week: Number(raw.day_of_week ?? 0),
    start_time: trimTimeHHmm(raw.start_time as string | null | undefined, "09:00"),
    end_time: trimTimeHHmm(raw.end_time as string | null | undefined, "18:00"),
  };
}

export function normalizeStaffProfile(
  raw: Record<string, unknown>,
  fallbackSalonId = 0,
): StaffProfile {
  const staffId = Number(raw.id ?? 0);
  const serviceIds = Array.isArray(raw.service_ids)
    ? raw.service_ids.map((id) => Number(id)).filter((id) => Number.isFinite(id))
    : [];

  return {
    id: staffId,
    user_id: Number(raw.user_id ?? 0),
    salon_id: Number(raw.salon_id ?? fallbackSalonId),
    salon_name: typeof raw.salon_name === "string" ? raw.salon_name : undefined,
    full_name: String(raw.full_name ?? ""),
    email: typeof raw.email === "string" ? raw.email : undefined,
    phone: typeof raw.phone === "string" ? raw.phone : undefined,
    specialization: String(raw.specialization ?? ""),
    bio: typeof raw.bio === "string" ? raw.bio : null,
    avg_rating: (raw.avg_rating as number | string | undefined) ?? 0,
    is_active: raw.is_active !== undefined ? Boolean(raw.is_active) : true,
    joined_at: String(raw.joined_at ?? ""),
    service_ids: serviceIds,
    portfolio_photos: Array.isArray(raw.portfolio_photos)
      ? raw.portfolio_photos.map((p) => normalizePortfolioPhoto(p as Record<string, unknown>, staffId))
      : undefined,
    shifts: Array.isArray(raw.shifts)
      ? raw.shifts.map((sh) => normalizeShift(sh as Record<string, unknown>, staffId))
      : undefined,
  };
}

export function normalizeSalon(raw: Record<string, unknown>): Salon {
  const salonId = Number(raw.id ?? 0);
  const rawStaff = raw.staff ?? raw.staff_profiles;
  const staff = Array.isArray(rawStaff)
    ? rawStaff.map((sp) => normalizeStaffProfile(sp as Record<string, unknown>, salonId))
    : undefined;
  const services = Array.isArray(raw.services)
    ? raw.services.map((svc) => normalizeService(svc as Record<string, unknown>, salonId))
    : undefined;
  const operatingHours = Array.isArray(raw.operating_hours)
    ? raw.operating_hours.map((oh) => normalizeOperatingHour(oh as Record<string, unknown>, salonId))
    : undefined;
  const photos = Array.isArray(raw.photos)
    ? raw.photos.map((p) => normalizeSalonPhoto(p as Record<string, unknown>, salonId))
    : undefined;

  let minPrice = raw.min_price as number | string | undefined;
  if (minPrice === undefined && services && services.length > 0) {
    const active = services.filter((s) => s.is_active);
    if (active.length > 0) {
      minPrice = Math.min(...active.map((s) => toNumber(s.price)));
    }
  }

  const distanceKm =
    typeof raw.distance_km === "number" && Number.isFinite(raw.distance_km)
      ? raw.distance_km
      : undefined;

  const reviewedByRaw = raw.reviewed_by ?? raw.reviewed_by_id;

  return {
    id: salonId,
    owner_id: Number(raw.owner_id ?? 0),
    owner_email: typeof raw.owner_email === "string" ? raw.owner_email : undefined,
    reviewed_by:
      reviewedByRaw !== null && reviewedByRaw !== undefined ? Number(reviewedByRaw) : null,
    name: String(raw.name ?? ""),
    description: typeof raw.description === "string" ? raw.description : null,
    gender_type: raw.gender_type as Salon["gender_type"],
    address: String(raw.address ?? ""),
    city: String(raw.city ?? ""),
    latitude: (raw.latitude as number | string | null | undefined) ?? null,
    longitude: (raw.longitude as number | string | null | undefined) ?? null,
    phone: String(raw.phone ?? ""),
    email: String(raw.email ?? ""),
    tax_id: String(raw.tax_id ?? ""),
    registration_certificate_url: normalizeMediaUrl(
      raw.registration_certificate_url as string | null | undefined,
    ),
    cover_photo_url: normalizeMediaUrl(raw.cover_photo_url as string | null | undefined),
    status: raw.status as Salon["status"],
    admin_note: typeof raw.admin_note === "string" ? raw.admin_note : null,
    reviewed_at: typeof raw.reviewed_at === "string" ? raw.reviewed_at : null,
    avg_rating: (raw.avg_rating as number | string | undefined) ?? 0,
    created_at: String(raw.created_at ?? ""),
    distance_km: distanceKm,
    min_price: minPrice,
    review_count: typeof raw.review_count === "number" ? raw.review_count : undefined,
    is_favorite: typeof raw.is_favorite === "boolean" ? raw.is_favorite : undefined,
    operating_hours: operatingHours,
    photos,
    services,
    staff,
  };
}

export function normalizePayment(raw: Record<string, unknown>, fallbackAppointmentId = 0): Payment {
  if ("estimated_total_price" in raw && raw.payment && typeof raw.payment === "object") {
    return normalizePayment(
      raw.payment as Record<string, unknown>,
      Number(raw.id ?? fallbackAppointmentId),
    );
  }
  return {
    id: Number(raw.id ?? 0),
    appointment_id: Number(raw.appointment_id ?? fallbackAppointmentId),
    amount: (raw.amount as number | string | undefined) ?? 0,
    method: (raw.method as Payment["method"]) ?? null,
    status: (raw.status as Payment["status"]) ?? "UNPAID",
    paid_at: typeof raw.paid_at === "string" ? raw.paid_at : null,
  };
}

export function normalizeAppointment(raw: Record<string, unknown>): Appointment {
  const id = Number(raw.id ?? raw.appointment_id ?? 0);
  const customerObj =
    raw.customer && typeof raw.customer === "object"
      ? (raw.customer as Record<string, unknown>)
      : undefined;
  const salonObj =
    raw.salon && typeof raw.salon === "object"
      ? (raw.salon as Record<string, unknown>)
      : undefined;
  const staffObj =
    raw.staff && typeof raw.staff === "object"
      ? (raw.staff as Record<string, unknown>)
      : undefined;

  const rawServices = raw.services ?? raw.appointment_services ?? [];
  const services: AppointmentServiceItem[] = Array.isArray(rawServices)
    ? rawServices.map((item) => {
        const s = item as Record<string, unknown>;
        return {
          id: Number(s.id ?? 0),
          appointment_id: Number(s.appointment_id ?? id),
          service_id: Number(s.service_id ?? 0),
          service_name: typeof s.service_name === "string" ? s.service_name : undefined,
          price_at_booking: (s.price_at_booking as number | string | undefined) ?? 0,
          duration_at_booking: Number(s.duration_at_booking ?? 0),
        };
      })
    : [];

  const staffIdRaw = raw.staff_id !== undefined ? raw.staff_id : staffObj?.id;
  const staffId = staffIdRaw !== null && staffIdRaw !== undefined ? Number(staffIdRaw) : null;

  return {
    id,
    customer_id: Number(raw.customer_id ?? customerObj?.id ?? 0),
    customer_name:
      typeof raw.customer_name === "string"
        ? raw.customer_name
        : typeof customerObj?.full_name === "string"
          ? customerObj.full_name
          : undefined,
    customer_phone:
      typeof raw.customer_phone === "string"
        ? raw.customer_phone
        : typeof customerObj?.phone === "string"
          ? customerObj.phone
          : undefined,
    salon_id: Number(raw.salon_id ?? salonObj?.id ?? 0),
    salon_name:
      typeof raw.salon_name === "string"
        ? raw.salon_name
        : typeof salonObj?.name === "string"
          ? salonObj.name
          : undefined,
    salon_address:
      typeof raw.salon_address === "string"
        ? raw.salon_address
        : typeof salonObj?.address === "string"
          ? salonObj.address
          : undefined,
    staff_id: staffId,
    staff_name:
      typeof raw.staff_name === "string"
        ? raw.staff_name
        : typeof staffObj?.full_name === "string"
          ? staffObj.full_name
          : undefined,
    confirmation_code: String(raw.confirmation_code ?? ""),
    start_datetime: String(raw.start_datetime ?? ""),
    end_datetime: String(raw.end_datetime ?? ""),
    status: raw.status as AppointmentStatus,
    any_staff_requested: Boolean(raw.any_staff_requested),
    total_duration_minutes: Number(raw.total_duration_minutes ?? 0),
    estimated_total_price: (raw.estimated_total_price as number | string | undefined) ?? 0,
    customer_note: typeof raw.customer_note === "string" ? raw.customer_note : null,
    cancellation_reason:
      typeof raw.cancellation_reason === "string" ? raw.cancellation_reason : null,
    cancelled_at: typeof raw.cancelled_at === "string" ? raw.cancelled_at : null,
    created_at: String(raw.created_at ?? raw.start_datetime ?? ""),
    updated_at: String(raw.updated_at ?? raw.start_datetime ?? ""),
    services,
    payment:
      raw.payment && typeof raw.payment === "object"
        ? normalizePayment(raw.payment as Record<string, unknown>, id)
        : undefined,
    has_review: typeof raw.has_review === "boolean" ? raw.has_review : undefined,
  };
}

export function normalizeReview(raw: Record<string, unknown>): Review {
  const reviewId = Number(raw.id ?? 0);
  const photos = Array.isArray(raw.photos)
    ? raw.photos.map((p) => {
        const item = p as Record<string, unknown>;
        return {
          id: Number(item.id ?? 0),
          review_id: Number(item.review_id ?? reviewId),
          image_url: normalizeMediaUrl(item.image_url as string | null | undefined) ?? "",
        };
      })
    : [];

  return {
    id: reviewId,
    appointment_id: Number(raw.appointment_id ?? 0),
    customer_id: Number(raw.customer_id ?? 0),
    customer_name: typeof raw.customer_name === "string" ? raw.customer_name : undefined,
    salon_id: Number(raw.salon_id ?? 0),
    staff_id: raw.staff_id !== null && raw.staff_id !== undefined ? Number(raw.staff_id) : null,
    staff_name: typeof raw.staff_name === "string" ? raw.staff_name : null,
    rating: Number(raw.rating ?? 0),
    comment: String(raw.comment ?? ""),
    created_at: String(raw.created_at ?? ""),
    photos,
  };
}

export function normalizeFavorite(raw: Record<string, unknown>): Favorite {
  const salon =
    raw.salon && typeof raw.salon === "object"
      ? { ...normalizeSalon(raw.salon as Record<string, unknown>), is_favorite: true }
      : undefined;

  return {
    customer_id: Number(raw.customer_id ?? 0),
    salon_id: Number(raw.salon_id ?? salon?.id ?? 0),
    created_at: String(raw.created_at ?? ""),
    salon,
  };
}

export function normalizeOwnerAnalytics(raw: Record<string, unknown>): OwnerAnalytics {
  const statusBreakdown = ALL_APPOINTMENT_STATUSES.reduce(
    (acc, status) => {
      acc[status] = 0;
      return acc;
    },
    {} as Record<AppointmentStatus, number>,
  );

  const rawBreakdown = (raw.status_breakdown ?? raw.volume_by_status) as
    | Record<string, unknown>
    | undefined;
  if (rawBreakdown && typeof rawBreakdown === "object") {
    for (const status of ALL_APPOINTMENT_STATUSES) {
      if (rawBreakdown[status] !== undefined) {
        statusBreakdown[status] = Number(rawBreakdown[status]) || 0;
      }
    }
  }

  const totalAppointments =
    typeof raw.total_appointments === "number"
      ? raw.total_appointments
      : ALL_APPOINTMENT_STATUSES.reduce((sum, status) => sum + statusBreakdown[status], 0);

  const rawSeries = Array.isArray(raw.revenue_series) ? raw.revenue_series : [];
  const revenueSeries = rawSeries.map((pt) => {
    const item = pt as Record<string, unknown>;
    return {
      label: String(item.label ?? item.period ?? ""),
      revenue: (item.revenue as number | string | undefined) ?? 0,
      appointments: Number(item.appointments ?? item.appointment_count ?? 0),
    };
  });

  const rawPeakHours = Array.isArray(raw.peak_hours) ? raw.peak_hours : [];
  const peakHours = rawPeakHours.map((pt) => {
    const item = pt as Record<string, unknown>;
    const rawHour = item.hour;
    const hour =
      typeof rawHour === "number"
        ? `${String(rawHour).padStart(2, "0")}:00`
        : String(rawHour ?? "");
    return {
      hour,
      count: Number(item.count ?? item.appointment_count ?? 0),
    };
  });

  const rawTopStaff = Array.isArray(raw.top_staff) ? raw.top_staff : [];
  const topStaff = rawTopStaff.map((row) => {
    const item = row as Record<string, unknown>;
    return {
      staff_id: Number(item.staff_id ?? 0),
      full_name: String(item.full_name ?? ""),
      appointment_count:
        typeof item.appointment_count === "number" ? item.appointment_count : undefined,
      completed_count: Number(item.completed_count ?? 0),
      revenue: (item.revenue as number | string | undefined) ?? 0,
      avg_rating: item.avg_rating as number | string | undefined,
    };
  });

  const totalRevenue = (raw.total_revenue as number | string | undefined) ?? 0;

  return {
    period: raw.period === "monthly" ? "monthly" : "daily",
    total_revenue: totalRevenue,
    paid_revenue: (raw.paid_revenue as number | string | undefined) ?? totalRevenue,
    unpaid_revenue: (raw.unpaid_revenue as number | string | undefined) ?? 0,
    total_appointments: totalAppointments,
    status_breakdown: statusBreakdown,
    revenue_series: revenueSeries,
    peak_hours: peakHours,
    top_staff: topStaff,
  };
}

export function normalizeAuditLog(raw: Record<string, unknown>): AuditLog {
  const actorEmail = typeof raw.actor_email === "string" ? raw.actor_email : undefined;
  return {
    id: Number(raw.id ?? 0),
    actor_id: Number(raw.actor_id ?? 0),
    actor_name:
      typeof raw.actor_name === "string" && raw.actor_name.trim()
        ? raw.actor_name
        : actorEmail,
    actor_email: actorEmail,
    action: String(raw.action ?? ""),
    target_type: String(raw.target_type ?? ""),
    target_id: Number(raw.target_id ?? 0),
    details:
      raw.details && typeof raw.details === "object"
        ? (raw.details as Record<string, unknown>)
        : {},
    created_at: String(raw.created_at ?? ""),
  };
}

function toStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item ?? "").trim()).filter(Boolean);
}

export function normalizeSalonReviewSummary(raw: Record<string, unknown>): SalonReviewSummary {
  const pctRaw = raw.positive_percent;
  const positivePercent =
    typeof pctRaw === "number" && Number.isFinite(pctRaw) ? pctRaw : null;

  return {
    salon_id: Number(raw.salon_id ?? 0),
    summary_text:
      typeof raw.summary_text === "string" && raw.summary_text.trim()
        ? raw.summary_text.trim()
        : null,
    top_positives: toStringList(raw.top_positives),
    top_complaints: toStringList(raw.top_complaints),
    positive_percent: positivePercent,
    review_count: Number(raw.review_count ?? 0),
    updated_at: typeof raw.updated_at === "string" ? raw.updated_at : null,
  };
}

export function normalizeFlaggedReview(raw: Record<string, unknown>): FlaggedReview {
  const sentimentRaw = String(raw.sentiment ?? "neutral").toLowerCase();
  const sentiment: ReviewSentiment =
    sentimentRaw === "positive" || sentimentRaw === "negative" ? sentimentRaw : "neutral";
  const statusRaw = String(raw.moderation_status ?? "PENDING_REVIEW").toUpperCase();
  const moderationStatus: ReviewModerationStatus =
    statusRaw === "OK" || statusRaw === "HIDDEN" ? statusRaw : "PENDING_REVIEW";

  return {
    review_id: Number(raw.review_id ?? 0),
    rating: Number(raw.rating ?? 0),
    comment: String(raw.comment ?? ""),
    salon_id: Number(raw.salon_id ?? 0),
    salon_name: String(raw.salon_name ?? ""),
    created_at: String(raw.created_at ?? ""),
    sentiment,
    is_toxic: Boolean(raw.is_toxic),
    is_spam: Boolean(raw.is_spam),
    rating_mismatch: Boolean(raw.rating_mismatch),
    is_flagged: raw.is_flagged !== undefined ? Boolean(raw.is_flagged) : true,
    reason: String(raw.reason ?? ""),
    moderation_status: moderationStatus,
    moderated_at: typeof raw.moderated_at === "string" ? raw.moderated_at : null,
    analyzed_at: String(raw.analyzed_at ?? ""),
  };
}
