import type { AppointmentStatus, PaymentMethod, TimeOffType } from "@/types/enums";
import type {
  Appointment,
  LocalFileAsset,
  PaginatedResponse,
  Payment,
  StaffPortfolioPhoto,
  StaffShift,
  StaffTimeOff,
} from "@/types/models";
import { apiClient } from "./client";
import {
  normalizeAppointment,
  normalizePayment,
  normalizePortfolioPhoto,
  normalizeShift,
} from "./normalizers";
import { unwrapList } from "./unwrap";

function toDateParam(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Baku",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(parsed);
      const y = parts.find((p) => p.type === "year")?.value;
      const m = parts.find((p) => p.type === "month")?.value;
      const d = parts.find((p) => p.type === "day")?.value;
      if (y && m && d) {
        return `${y}-${m}-${d}`;
      }
    } catch {
      // Fallback below
    }
  }

  const dateMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  return dateMatch ? dateMatch[1] : trimmed;
}

export const staffApi = {
  async getSchedule(params?: { from?: string; to?: string }): Promise<Appointment[]> {
    const cleanParams: Record<string, string> = {};
    const fromDate = toDateParam(params?.from);
    const toDate = toDateParam(params?.to);
    if (fromDate) cleanParams.from = fromDate;
    if (toDate) cleanParams.to = toDate;

    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >("/staff/schedule/", {
      params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
    });
    return unwrapList(data).map(normalizeAppointment);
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

  async settlePayment(appointmentId: number, method: PaymentMethod): Promise<Payment> {
    const { data } = await apiClient.patch<Record<string, unknown>>(
      `/staff/appointments/${appointmentId}/payment/`,
      { method, status: "PAID" },
    );
    return normalizePayment(data, appointmentId);
  },

  async listShifts(): Promise<StaffShift[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >("/staff/shifts/");
    return unwrapList(data).map((row) => normalizeShift(row));
  },

  async createShift(payload: Omit<StaffShift, "id" | "staff_id">): Promise<StaffShift> {
    const { data } = await apiClient.post<Record<string, unknown>>("/staff/shifts/", payload);
    return normalizeShift(data);
  },

  async updateShift(
    shiftId: number,
    payload: Partial<Omit<StaffShift, "id" | "staff_id">>,
  ): Promise<StaffShift> {
    const { data } = await apiClient.patch<Record<string, unknown>>(
      `/staff/shifts/${shiftId}/`,
      payload,
    );
    return normalizeShift(data);
  },

  async deleteShift(shiftId: number): Promise<void> {
    await apiClient.delete(`/staff/shifts/${shiftId}/`);
  },

  async listTimeOff(): Promise<StaffTimeOff[]> {
    const { data } = await apiClient.get<StaffTimeOff[] | PaginatedResponse<StaffTimeOff>>(
      "/staff/time-off/",
    );
    return unwrapList(data);
  },

  async createTimeOff(payload: {
    start_datetime: string;
    end_datetime: string;
    type: TimeOffType;
    reason?: string;
  }): Promise<StaffTimeOff> {
    const { data } = await apiClient.post<StaffTimeOff>("/staff/time-off/", payload);
    return data;
  },

  async deleteTimeOff(timeOffId: number): Promise<void> {
    await apiClient.delete(`/staff/time-off/${timeOffId}/`);
  },

  async listPortfolioPhotos(): Promise<StaffPortfolioPhoto[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >("/staff/portfolio-photos/");
    return unwrapList(data).map((row) => normalizePortfolioPhoto(row));
  },

  async uploadPortfolioPhoto(
    image: LocalFileAsset,
    caption?: string,
  ): Promise<StaffPortfolioPhoto> {
    const formData = new FormData();
    formData.append("image", {
      uri: image.uri,
      name: image.name ?? "portfolio.jpg",
      type: image.type ?? "image/jpeg",
    } as unknown as Blob);
    if (caption?.trim()) {
      formData.append("caption", caption.trim());
    }
    const { data } = await apiClient.post<Record<string, unknown>>(
      "/staff/portfolio-photos/",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return normalizePortfolioPhoto(data);
  },

  async deletePortfolioPhoto(photoId: number): Promise<void> {
    await apiClient.delete(`/staff/portfolio-photos/${photoId}/`);
  },
};
