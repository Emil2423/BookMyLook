import type {
  AppointmentStatus,
  GenderApplicability,
  GenderType,
  PaymentMethod,
} from "@/types/enums";
import type {
  Appointment,
  LocalFileAsset,
  OwnerAnalytics,
  PaginatedResponse,
  Payment,
  Salon,
  SalonOperatingHour,
  SalonPhoto,
  Service,
  StaffProfile,
  StaffShift,
  StaffTimeOff,
} from "@/types/models";
import { apiClient } from "./client";
import {
  normalizeAppointment,
  normalizeOperatingHour,
  normalizeOwnerAnalytics,
  normalizePayment,
  normalizeSalon,
  normalizeSalonPhoto,
  normalizeService,
  normalizeShift,
  normalizeStaffProfile,
} from "./normalizers";
import { unwrapList } from "./unwrap";

export interface SalonUpsertPayload {
  name: string;
  description?: string;
  gender_type: GenderType;
  address: string;
  city: string;
  latitude?: number;
  longitude?: number;
  phone: string;
  email: string;
  tax_id: string;
  registration_certificate?: LocalFileAsset;
  cover_photo?: LocalFileAsset;
  registration_certificate_url?: string;
  cover_photo_url?: string;
}

export interface ServiceUpsertPayload {
  category_id: number;
  name: string;
  description?: string;
  gender_applicability: GenderApplicability;
  price: number;
  duration_minutes: number;
  is_active?: boolean;
}

function buildSalonBody(payload: Partial<SalonUpsertPayload>) {
  if (payload.registration_certificate || payload.cover_photo) {
    const formData = new FormData();
    for (const [k, v] of Object.entries(payload)) {
      if (v === undefined || v === null) continue;
      if (k === "registration_certificate" || k === "cover_photo") {
        const asset = v as LocalFileAsset;
        formData.append(k, {
          uri: asset.uri,
          name: asset.name ?? `${k}.jpg`,
          type: asset.type ?? "image/jpeg",
        } as unknown as Blob);
      } else {
        formData.append(k, String(v));
      }
    }
    return { body: formData, isMultipart: true };
  }
  return { body: payload, isMultipart: false };
}

export const ownerApi = {
  async listSalons(): Promise<Salon[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >("/owner/salons/");
    return unwrapList(data).map(normalizeSalon);
  },

  async createSalon(payload: SalonUpsertPayload): Promise<Salon> {
    const prepared: SalonUpsertPayload = {
      ...payload,
      latitude: payload.latitude ?? 40.3777,
      longitude: payload.longitude ?? 49.8519,
    };
    const { body, isMultipart } = buildSalonBody(prepared);
    const { data } = await apiClient.post<Record<string, unknown>>(
      "/owner/salons/",
      body,
      isMultipart ? { headers: { "Content-Type": "multipart/form-data" } } : undefined,
    );
    return normalizeSalon(data);
  },

  async updateSalon(salonId: number, payload: Partial<SalonUpsertPayload>): Promise<Salon> {
    const { body, isMultipart } = buildSalonBody(payload);
    const { data } = await apiClient.patch<Record<string, unknown>>(
      `/owner/salons/${salonId}/`,
      body,
      isMultipart ? { headers: { "Content-Type": "multipart/form-data" } } : undefined,
    );
    return normalizeSalon(data);
  },

  async saveOperatingHours(
    salonId: number,
    operatingHours: Omit<SalonOperatingHour, "id" | "salon_id">[],
  ): Promise<SalonOperatingHour[]> {
    const wireEntries = operatingHours.map((entry) => ({
      day_of_week: entry.day_of_week,
      open_time: entry.is_closed ? null : entry.open_time,
      close_time: entry.is_closed ? null : entry.close_time,
      is_closed: entry.is_closed,
    }));
    const { data } = await apiClient.put<Record<string, unknown>[]>(
      `/owner/salons/${salonId}/operating-hours/`,
      { operating_hours: wireEntries },
    );
    return unwrapList(data).map((row) => normalizeOperatingHour(row, salonId));
  },

  async listPhotos(salonId: number): Promise<SalonPhoto[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >(`/owner/salons/${salonId}/photos/`);
    return unwrapList(data).map((row) => normalizeSalonPhoto(row, salonId));
  },

  async uploadPhoto(salonId: number, image: LocalFileAsset): Promise<SalonPhoto> {
    const formData = new FormData();
    formData.append("image", {
      uri: image.uri,
      name: image.name ?? "salon-gallery.jpg",
      type: image.type ?? "image/jpeg",
    } as unknown as Blob);
    const { data } = await apiClient.post<Record<string, unknown>>(
      `/owner/salons/${salonId}/photos/`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return normalizeSalonPhoto(data, salonId);
  },

  async deletePhoto(salonId: number, photoId: number): Promise<void> {
    await apiClient.delete(`/owner/salons/${salonId}/photos/${photoId}/`);
  },

  async listServices(salonId: number): Promise<Service[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >(`/owner/salons/${salonId}/services/`);
    return unwrapList(data).map((row) => normalizeService(row, salonId));
  },

  async createService(salonId: number, payload: ServiceUpsertPayload): Promise<Service> {
    const { data } = await apiClient.post<Record<string, unknown>>(
      `/owner/salons/${salonId}/services/`,
      payload,
    );
    return normalizeService(data, salonId);
  },

  async updateService(
    salonId: number,
    serviceId: number,
    payload: Partial<ServiceUpsertPayload>,
  ): Promise<Service> {
    const { data } = await apiClient.patch<Record<string, unknown>>(
      `/owner/salons/${salonId}/services/${serviceId}/`,
      payload,
    );
    return normalizeService(data, salonId);
  },

  async deleteService(salonId: number, serviceId: number): Promise<void> {
    await apiClient.delete(`/owner/salons/${salonId}/services/${serviceId}/`);
  },

  async listStaff(salonId: number): Promise<StaffProfile[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >(`/owner/salons/${salonId}/staff/`);
    return unwrapList(data).map((row) => normalizeStaffProfile(row, salonId));
  },

  async addStaff(
    salonId: number,
    payload: {
      email: string;
      full_name?: string;
      phone?: string;
      password?: string;
      specialization?: string;
      bio?: string;
      service_ids: number[];
    },
  ): Promise<StaffProfile> {
    const { data } = await apiClient.post<Record<string, unknown>>(
      `/owner/salons/${salonId}/staff/`,
      payload,
    );
    return normalizeStaffProfile(data, salonId);
  },

  async updateStaff(
    salonId: number,
    staffId: number,
    payload: Partial<Pick<StaffProfile, "specialization" | "bio" | "service_ids" | "is_active">>,
  ): Promise<StaffProfile> {
    const { data } = await apiClient.patch<Record<string, unknown>>(
      `/owner/salons/${salonId}/staff/${staffId}/`,
      payload,
    );
    return normalizeStaffProfile(data, salonId);
  },

  async removeStaff(salonId: number, staffId: number): Promise<void> {
    await apiClient.delete(`/owner/salons/${salonId}/staff/${staffId}/`);
  },

  async addStaffShift(
    salonId: number,
    staffId: number,
    payload: Omit<StaffShift, "id" | "staff_id">,
  ): Promise<StaffShift> {
    const { data } = await apiClient.post<Record<string, unknown>>(
      `/owner/salons/${salonId}/staff/${staffId}/shifts/`,
      payload,
    );
    return normalizeShift(data, staffId);
  },

  async addStaffTimeOff(
    salonId: number,
    staffId: number,
    payload: Omit<StaffTimeOff, "id" | "staff_id">,
  ): Promise<StaffTimeOff> {
    const { data } = await apiClient.post<StaffTimeOff>(
      `/owner/salons/${salonId}/staff/${staffId}/time-off/`,
      payload,
    );
    return data;
  },

  async updateAppointmentStatus(
    appointmentId: number,
    payload: { status: AppointmentStatus; reason?: string },
  ): Promise<Appointment> {
    const { data } = await apiClient.patch<Record<string, unknown>>(
      `/staff/appointments/${appointmentId}/status/`,
      { status: payload.status },
    );
    return normalizeAppointment(data);
  },

  async settleAppointmentPayment(
    appointmentId: number,
    method: PaymentMethod,
  ): Promise<Payment> {
    const { data } = await apiClient.patch<Record<string, unknown>>(
      `/staff/appointments/${appointmentId}/payment/`,
      { method, status: "PAID" },
    );
    return normalizePayment(data, appointmentId);
  },

  async getAnalytics(
    salonId: number,
    period: "daily" | "monthly" = "daily",
  ): Promise<OwnerAnalytics> {
    const { data } = await apiClient.get<Record<string, unknown>>(
      `/owner/salons/${salonId}/analytics/`,
      {
        params: { period },
      },
    );
    return normalizeOwnerAnalytics(data);
  },
};
