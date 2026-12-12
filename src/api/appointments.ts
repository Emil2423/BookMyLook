import type {
  Appointment,
  CreateAppointmentPayload,
  PaginatedResponse,
  ReschedulePayload,
} from "@/types/models";
import { apiClient } from "./client";
import { unwrapList } from "./unwrap";

export const appointmentsApi = {
  async list(): Promise<Appointment[]> {
    const { data } = await apiClient.get<Appointment[] | PaginatedResponse<Appointment>>(
      "/appointments/",
    );
    return unwrapList(data);
  },

  async create(payload: CreateAppointmentPayload): Promise<Appointment> {
    const { data } = await apiClient.post<Appointment>("/appointments/", payload);
    return data;
  },

  async getVoucher(appointmentId: number): Promise<Appointment> {
    const { data } = await apiClient.get<Appointment>(`/appointments/${appointmentId}/voucher/`);
    return data;
  },

  async reschedule(appointmentId: number, payload: ReschedulePayload): Promise<Appointment> {
    const { data } = await apiClient.post<Appointment>(
      `/appointments/${appointmentId}/reschedule/`,
      payload,
    );
    return data;
  },

  async cancel(appointmentId: number, cancellationReason?: string): Promise<Appointment> {
    const { data } = await apiClient.post<Appointment>(`/appointments/${appointmentId}/cancel/`, {
      cancellation_reason: cancellationReason,
    });
    return data;
  },
};
