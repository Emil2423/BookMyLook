import type {
  Appointment,
  CreateAppointmentPayload,
  PaginatedResponse,
  ReschedulePayload,
} from "@/types/models";
import { apiClient } from "./client";
import { normalizeAppointment } from "./normalizers";
import { unwrapList } from "./unwrap";

export const appointmentsApi = {
  async list(): Promise<Appointment[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >("/appointments/");
    return unwrapList(data).map(normalizeAppointment);
  },

  async create(payload: CreateAppointmentPayload): Promise<Appointment> {
    const wirePayload = {
      salon_id: payload.salon_id,
      service_ids: payload.service_ids,
      start_datetime: payload.start_datetime,
      staff_id: payload.any_staff_requested ? null : (payload.staff_id ?? null),
      customer_note: payload.customer_note ?? "",
    };
    const { data } = await apiClient.post<Record<string, unknown>>("/appointments/", wirePayload);
    return normalizeAppointment(data);
  },

  async getVoucher(appointmentId: number): Promise<Appointment> {
    const { data } = await apiClient.get<Record<string, unknown>>(
      `/appointments/${appointmentId}/voucher/`,
    );
    return normalizeAppointment(data);
  },

  async reschedule(appointmentId: number, payload: ReschedulePayload): Promise<Appointment> {
    const wirePayload = {
      new_start_datetime: payload.start_datetime,
      staff_id: payload.any_staff_requested ? null : (payload.staff_id ?? null),
    };
    const { data } = await apiClient.post<Record<string, unknown>>(
      `/appointments/${appointmentId}/reschedule/`,
      wirePayload,
    );
    return normalizeAppointment(data);
  },

  async cancel(appointmentId: number, cancellationReason?: string): Promise<Appointment> {
    const { data } = await apiClient.post<Record<string, unknown>>(
      `/appointments/${appointmentId}/cancel/`,
      {
        cancellation_reason: cancellationReason ?? "",
      },
    );
    return normalizeAppointment(data);
  },
};
