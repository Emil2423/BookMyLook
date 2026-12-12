import type { SalonFilterParams } from "@/types/models";

/** Serializes customer discovery filters into clean query params for GET /api/salons/. */
export function serializeSalonFilters(filters: SalonFilterParams): Record<string, string | number> {
  const params: Record<string, string | number> = {};

  if (filters.search?.trim()) {
    params.search = filters.search.trim();
  }
  if (filters.city?.trim()) {
    params.city = filters.city.trim();
  }
  if (filters.gender_type && filters.gender_type !== "ALL") {
    params.gender_type = filters.gender_type;
  }
  if (filters.category_id !== undefined && filters.category_id > 0) {
    params.category_id = filters.category_id;
  }
  if (filters.min_rating !== undefined && filters.min_rating > 0) {
    params.min_rating = filters.min_rating;
  }
  if (filters.min_price !== undefined && filters.min_price >= 0) {
    params.min_price = filters.min_price;
  }
  if (filters.max_price !== undefined && filters.max_price > 0) {
    params.max_price = filters.max_price;
  }
  if (filters.lat !== undefined && filters.lng !== undefined) {
    params.lat = filters.lat;
    params.lng = filters.lng;
    if (filters.radius_km !== undefined && filters.radius_km > 0) {
      params.radius_km = filters.radius_km;
    }
  }

  return params;
}
