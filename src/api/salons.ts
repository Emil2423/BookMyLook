import type {
  PaginatedResponse,
  Salon,
  SalonFilterParams,
  ServiceCategory,
  TimeSlot,
} from "@/types/models";
import { serializeSalonFilters } from "@/utils/queryParams";
import { apiClient } from "./client";
import { unwrapList } from "./unwrap";

export const salonsApi = {
  async getCategories(): Promise<ServiceCategory[]> {
    const { data } = await apiClient.get<ServiceCategory[] | PaginatedResponse<ServiceCategory>>(
      "/categories/",
    );
    return unwrapList(data);
  },

  async list(filters: SalonFilterParams = {}): Promise<Salon[]> {
    const params = serializeSalonFilters(filters);
    const { data } = await apiClient.get<Salon[] | PaginatedResponse<Salon>>("/salons/", {
      params,
    });
    return unwrapList(data);
  },

  async getById(id: number): Promise<Salon> {
    const { data } = await apiClient.get<Salon>(`/salons/${id}/`);
    return data;
  },

  async getSlots(
    salonId: number,
    query: { date: string; service_ids: number[]; staff_id?: number | null },
  ): Promise<TimeSlot[]> {
    const params: Record<string, string | number> = {
      date: query.date,
      service_ids: query.service_ids.join(","),
    };
    if (query.staff_id) {
      params.staff_id = query.staff_id;
    }
    const { data } = await apiClient.get<TimeSlot[] | PaginatedResponse<TimeSlot>>(
      `/salons/${salonId}/slots/`,
      { params },
    );
    return unwrapList(data);
  },
};
