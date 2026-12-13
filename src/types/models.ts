import type {
  AppointmentStatus,
  DevicePlatform,
  GenderApplicability,
  GenderType,
  NotificationType,
  PaymentMethod,
  PaymentStatus,
  ReviewModerationStatus,
  ReviewSentiment,
  SalonStatus,
  TimeOffType,
  UserRole,
} from "./enums";

export interface StaffPortfolioPhoto {
  id: number;
  staff_id: number;
  image_url: string;
  caption: string | null;
}

export interface StaffShift {
  id: number;
  staff_id: number;
  day_of_week: number; // 0 = Monday .. 6 = Sunday
  start_time: string; // HH:mm
  end_time: string; // HH:mm
}

export interface StaffTimeOff {
  id: number;
  staff_id: number;
  start_datetime: string;
  end_datetime: string;
  type: TimeOffType;
  reason: string | null;
}

export interface StaffProfile {
  id: number;
  user_id: number;
  salon_id: number;
  salon_name?: string;
  full_name: string;
  email?: string;
  phone?: string;
  specialization: string;
  bio: string | null;
  avg_rating: number | string;
  is_active: boolean;
  joined_at: string;
  service_ids: number[];
  portfolio_photos?: StaffPortfolioPhoto[];
  shifts?: StaffShift[];
}

export interface User {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  last_login: string | null;
  staff_profile?: StaffProfile | null;
}

export interface DeviceToken {
  id: number;
  user_id: number;
  expo_push_token: string;
  platform: DevicePlatform;
  created_at: string;
}

export interface SalonOperatingHour {
  id: number;
  salon_id: number;
  day_of_week: number; // 0 = Monday .. 6 = Sunday
  open_time: string;
  close_time: string;
  is_closed: boolean;
}

export interface SalonPhoto {
  id: number;
  salon_id: number;
  image_url: string;
  uploaded_at: string;
}

export interface ServiceCategory {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
}

export interface Service {
  id: number;
  salon_id: number;
  category_id: number;
  category_name?: string;
  name: string;
  description: string | null;
  gender_applicability: GenderApplicability;
  price: number | string;
  duration_minutes: number;
  is_active: boolean;
}

export interface Salon {
  id: number;
  owner_id: number;
  owner_email?: string;
  reviewed_by: number | null;
  name: string;
  description: string | null;
  gender_type: GenderType;
  address: string;
  city: string;
  latitude: number | string | null;
  longitude: number | string | null;
  phone: string;
  email: string;
  tax_id: string;
  registration_certificate_url: string | null;
  cover_photo_url: string | null;
  status: SalonStatus;
  admin_note: string | null;
  reviewed_at: string | null;
  avg_rating: number | string;
  created_at: string;
  distance_km?: number;
  min_price?: number | string;
  review_count?: number;
  is_favorite?: boolean;
  operating_hours?: SalonOperatingHour[];
  photos?: SalonPhoto[];
  services?: Service[];
  staff?: StaffProfile[];
}

export interface AppointmentServiceItem {
  id: number;
  appointment_id: number;
  service_id: number;
  service_name?: string;
  price_at_booking: number | string;
  duration_at_booking: number;
}

export interface Payment {
  id: number;
  appointment_id: number;
  amount: number | string;
  method: PaymentMethod | null;
  status: PaymentStatus;
  paid_at: string | null;
}

export interface Appointment {
  id: number;
  customer_id: number;
  customer_name?: string;
  customer_phone?: string;
  salon_id: number;
  salon_name?: string;
  salon_address?: string;
  staff_id: number | null;
  staff_name?: string;
  confirmation_code: string;
  start_datetime: string;
  end_datetime: string;
  status: AppointmentStatus;
  any_staff_requested: boolean;
  total_duration_minutes: number;
  estimated_total_price: number | string;
  customer_note: string | null;
  cancellation_reason: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  services: AppointmentServiceItem[];
  payment?: Payment;
  has_review?: boolean;
}

export interface ReviewPhoto {
  id: number;
  review_id: number;
  image_url: string;
}

export interface Review {
  id: number;
  appointment_id: number;
  customer_id: number;
  customer_name?: string;
  salon_id: number;
  staff_id: number | null;
  staff_name?: string | null;
  rating: number;
  comment: string;
  created_at: string;
  photos: ReviewPhoto[];
}

export interface SalonReviewSummary {
  salon_id: number;
  summary_text: string | null;
  top_positives: string[];
  top_complaints: string[];
  positive_percent: number | null;
  review_count: number;
  updated_at: string | null;
}

export interface FlaggedReview {
  review_id: number;
  rating: number;
  comment: string;
  salon_id: number;
  salon_name: string;
  created_at: string;
  sentiment: ReviewSentiment;
  is_toxic: boolean;
  is_spam: boolean;
  rating_mismatch: boolean;
  is_flagged: boolean;
  reason: string;
  moderation_status: ReviewModerationStatus;
  moderated_at: string | null;
  analyzed_at: string;
}

export interface Favorite {
  customer_id: number;
  salon_id: number;
  created_at: string;
  salon?: Salon;
}

export interface NotificationItem {
  id: number;
  user_id: number;
  appointment_id: number | null;
  type: NotificationType;
  title: string;
  body: string;
  is_read: boolean;
  sent_at: string;
}

export interface AuditLog {
  id: number;
  actor_id: number;
  actor_name?: string;
  actor_email?: string;
  action: string;
  target_type: string;
  target_id: number;
  details: Record<string, unknown>;
  created_at: string;
}

export interface TimeSlot {
  start_datetime: string;
  end_datetime: string;
  start_time: string;
  end_time: string;
  available_staff_ids: number[];
  available: boolean;
}

export interface OwnerAnalytics {
  period: "daily" | "monthly";
  total_revenue: number | string;
  paid_revenue: number | string;
  unpaid_revenue: number | string;
  total_appointments: number;
  status_breakdown: Record<AppointmentStatus, number>;
  revenue_series: { label: string; revenue: number | string; appointments: number }[];
  peak_hours: { hour: string; count: number }[];
  top_staff: {
    staff_id: number;
    full_name: string;
    appointment_count?: number;
    completed_count: number;
    revenue: number | string;
    avg_rating?: number | string;
  }[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  role: Exclude<UserRole, "ADMIN">;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user?: User;
}

export interface SalonFilterParams {
  search?: string;
  city?: string;
  gender_type?: GenderType | "ALL";
  category_id?: number;
  min_rating?: number;
  min_price?: number;
  max_price?: number;
  lat?: number;
  lng?: number;
  radius_km?: number;
}

export interface CreateAppointmentPayload {
  salon_id: number;
  service_ids: number[];
  staff_id: number | null;
  any_staff_requested?: boolean;
  start_datetime: string;
  customer_note?: string;
}

export interface ReschedulePayload {
  start_datetime: string;
  staff_id?: number | null;
  any_staff_requested?: boolean;
}

export interface LocalFileAsset {
  uri: string;
  name?: string;
  type?: string;
}

export interface ReviewPayload {
  appointment_id: number;
  rating: number;
  comment: string;
  photos?: LocalFileAsset[];
}
