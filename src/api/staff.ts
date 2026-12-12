import type { AppointmentStatus, PaymentMethod, TimeOffType } from "@/types/enums";
import type {
  Appointment,
  JoinSalonPayload,
  LocalFileAsset,
  PaginatedResponse,
  StaffPortfolioPhoto,
  StaffProfile,
  StaffShift,
  StaffTimeOff,
} from "@/types/models";
import { apiClient } from "./client";
import { unwrapList } from "./unwrap";

export const staffApi = {
  async joinSalon(payload: JoinSalonPayload): Promise<StaffProfile> {
    const { data } = await apiClient.post<StaffProfile>("/staff/join-salon/", payload);
    return data;
  },

  async getSchedule(params?: { from?: string; to?: string }): Promise<Appointment[]> {
    const { data } = await apiClient.get<Appointment[] | PaginatedResponse<Appointment>>(
      "/staff/schedule/",
      { params },
    );
    return unwrapList(data);
  },

  async updateAppointmentStatus(
    appointmentId: number,
    payload: { status: AppointmentStatus; reason?: string },
  ): Promise<Appointment> {
    const { data } = await apiClient.patch<Appointment>(
      `/staff/appointments/${appointmentId}/status/`,
      payload,
    );
    return data;
  },

  async settlePayment(appointmentId: number, method: PaymentMethod): Promise<Appointment> {
    const { data } = await apiClient.patch<Appointment>(
      `/staff/appointments/${appointmentId}/payment/`,
      { method, status: "PAID" },
    );
    return data;
  },

  async listShifts(): Promise<StaffShift[]> {
    const { data } = await apiClient.get<StaffShift[] | PaginatedResponse<StaffShift>>(
      "/staff/shifts/",
    );
    return unwrapList(data);
  },

  async createShift(payload: Omit<StaffShift, "id" | "staff_id">): Promise<StaffShift> {
    const { data } = await apiClient.post<StaffShift>("/staff/shifts/", payload);
    return data;
  },

  async updateShift(
    shiftId: number,
    payload: Partial<Omit<StaffShift, "id" | "staff_id">>,
  ): Promise<StaffShift> {
    const { data } = await apiClient.patch<StaffShift>(`/staff/shifts/${shiftId}/`, payload);
    return data;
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
      StaffPortfolioPhoto[] | PaginatedResponse<StaffPortfolioPhoto>
    >("/staff/portfolio-photos/");
    return unwrapList(data);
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
    const { data } = await apiClient.post<StaffPortfolioPhoto>(
      "/staff/portfolio-photos/",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },

  async deletePortfolioPhoto(photoId: number): Promise<void> {
    await apiClient.delete(`/staff/portfolio-photos/${photoId}/`);
  },
};
