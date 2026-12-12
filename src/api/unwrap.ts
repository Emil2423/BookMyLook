import type { PaginatedResponse } from "@/types/models";

/** Unwraps either DRF paginated responses ({ count, results }) or plain arrays. */
export function unwrapList<T>(payload: T[] | PaginatedResponse<T>): T[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && typeof payload === "object" && Array.isArray(payload.results)) {
    return payload.results;
  }
  return [];
}
