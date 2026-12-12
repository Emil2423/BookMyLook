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
  Salon,
  SalonOperatingHour,
  SalonPhoto,
  Service,
  StaffProfile,
  StaffShift,
  StaffTimeOff,
} from "@/types/models";
import { apiClient } from "./client";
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
    const { data } = await apiClient.get<Salon[] | PaginatedResponse<Salon>>("/owner/salons/");
    return unwrapList(data);
  },

  async createSalon(payload: SalonUpsertPayload): Promise<Salon> {
    const { body, isMultipart } = buildSalonBody(payload);
    const { data } = await apiClient.post<Salon>(
      "/owner/salons/",
      body,
      isMultipart ? { headers: { "Content-Type": "multipart/form-data" } } : undefined,
    );
    return data;
  },

  async updateSalon(salonId: number, payload: Partial<SalonUpsertPayload>): Promise<Salon> {
    const { body, isMultipart } = buildSalonBody(payload);
    const { data } = await apiClient.patch<Salon>(
      `/owner/salons/${salonId}/`,
      body,
      isMultipart ? { headers: { "Content-Type": "multipart/form-data" } } : undefined,
    );
    return data;
  },

  async saveOperatingHours(
    salonId: number,
    operatingHours: Array<Omit<SalonOperatingHour, "id" | "salon_id">>,
  ): Promise<SalonOperatingHour[]> {
    const { data } = await apiClient.put<SalonOperatingHour[]>(
      `/owner/salons/${salonId}/operating-hours/`,
      { operating_hours: operatingHours },
    );
    return data;
  },

  async uploadPhoto(salonId: number, image: LocalFileAsset): Promise<SalonPhoto> {
    const formData = new FormData();
    formData.append("image", {
      uri: image.uri,
      name: image.name ?? "salon-gallery.jpg",
      type: image.type ?? "image/jpeg",
    } as unknown as Blob);
    const { data } = await apiClient.post<SalonPhoto>(`/owner/salons/${salonId}/photos/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  async deletePhoto(salonId: number, photoId: number): Promise<void> {
    await apiClient.delete(`/owner/salons/${salonId}/photos/${photoId}/`);
  },

  async rotateInviteCode(salonId: number): Promise<{ invite_code: string }> {
    const { data } = await apiClient.post<{ invite_code: string }>(
      `/owner/salons/${salonId}/invite-code/`,
    );
    return data;
  },

  async listServices(salonId: number): Promise<Service[]> {
    const { data } = await apiClient.get<Service[] | PaginatedResponse<Service>>(
      `/owner/salons/${salonId}/services/`,
    );
    return unwrapList(data);
  },

  async createService(salonId: number, payload: ServiceUpsertPayload): Promise<Service> {
    const { data } = await apiClient.post<Service>(`/owner/salons/${salonId}/services/`, payload);
    return data;
  },

  async updateService(
    salonId: number,
    serviceId: number,
    payload: Partial<ServiceUpsertPayload>,
  ): Promise<Service> {
    const { data } = await apiClient.patch<Service>(
      `/owner/salons/${salonId}/services/${serviceId}/`,
      payload,
    );
    return data;
  },

  async deleteService(salonId: number, serviceId: number): Promise<void> {
    await apiClient.delete(`/owner/salons/${salonId}/services/${serviceId}/`);
  },

  async listStaff(salonId: number): Promise<StaffProfile[]> {
    const { data } = await apiClient.get<StaffProfile[] | PaginatedResponse<StaffProfile>>(
      `/owner/salons/${salonId}/staff/`,
    );
    return unwrapList(data);
  },

  async addStaff(
    salonId: number,
    payload: {
      email: string;
      full_name?: string;
      phone?: string;
      specialization?: string;
      service_ids: number[];
    },
  ): Promise<StaffProfile> {
    const { data } = await apiClient.post<StaffProfile>(
      `/owner/salons/${salonId}/staff/`,
      payload,
    );
    return data;
  },

  async updateStaff(
    salonId: number,
    staffId: number,
    payload: Partial<Pick<StaffProfile, "specialization" | "bio" | "service_ids" | "is_active">>,
  ): Promise<StaffProfile> {
    const { data } = await apiClient.patch<StaffProfile>(
      `/owner/salons/${salonId}/staff/${staffId}/`,
      payload,
    );
    return data;
  },

  async removeStaff(salonId: number, staffId: number): Promise<void> {
    await apiClient.delete(`/owner/salons/${salonId}/staff/${staffId}/`);
  },

  async addStaffShift(
    salonId: number,
    staffId: number,
    payload: Omit<StaffShift, "id" | "staff_id">,
  ): Promise<StaffShift> {
    const { data } = await apiClient.post<StaffShift>(
      `/owner/salons/${salonId}/staff/${staffId}/shifts/`,
      payload,
    );
    return data;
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

  async getAppointments(
    salonId: number,
    params?: { staff_id?: number; status?: AppointmentStatus | "ALL" },
  ): Promise<Appointment[]> {
    const { data } = await apiClient.get<Appointment[] | PaginatedResponse<Appointment>>(
      `/owner/salons/${salonId}/appointments/`,
      { params },
    );
    return unwrapList(data);
  },

  async updateAppointmentStatus(
    salonId: number,
    appointmentId: number,
    payload: { status: AppointmentStatus; reason?: string },
  ): Promise<Appointment> {
    const { data } = await apiClient.patch<Appointment>(
      `/owner/salons/${salonId}/appointments/${appointmentId}/status/`,
      payload,
    );
    return data;
  },

  async settleAppointmentPayment(
    salonId: number,
    appointmentId: number,
    method: PaymentMethod,
  ): Promise<Appointment> {
    const { data } = await apiClient.patch<Appointment>(
      `/owner/salons/${salonId}/appointments/${appointmentId}/payment/`,
      { method, status: "PAID" },
    );
    return data;
  },

  async getAnalytics(salonId: number, period: "daily" | "monthly" = "daily"): Promise<OwnerAnalytics> {
    const { data } = await apiClient.get<OwnerAnalytics>(`/owner/salons/${salonId}/analytics/`, {
      params: { period },
    });
    return data;
  },
};
