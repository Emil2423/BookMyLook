import type { Favorite, PaginatedResponse } from "@/types/models";
import { apiClient } from "./client";
import { normalizeFavorite } from "./normalizers";
import { unwrapList } from "./unwrap";

export const favoritesApi = {
  async list(): Promise<Favorite[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >("/favorites/");
    return unwrapList(data).map(normalizeFavorite);
  },

  async add(salonId: number): Promise<void> {
    await apiClient.post("/favorites/", { salon_id: salonId });
  },

  async remove(salonId: number): Promise<void> {
    await apiClient.delete(`/favorites/${salonId}/`);
  },
};
