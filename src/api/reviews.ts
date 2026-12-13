import type { PaginatedResponse, Review, ReviewPayload, SalonReviewSummary } from "@/types/models";
import { apiClient } from "./client";
import { normalizeReview, normalizeSalonReviewSummary } from "./normalizers";
import { unwrapList } from "./unwrap";

export const reviewsApi = {
  async listBySalon(salonId: number): Promise<Review[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >(`/salons/${salonId}/reviews/`);
    return unwrapList(data).map(normalizeReview);
  },

  async getSalonSummary(salonId: number): Promise<SalonReviewSummary> {
    const { data } = await apiClient.get<Record<string, unknown>>(
      `/ai/salons/${salonId}/review-summary/`,
    );
    return normalizeSalonReviewSummary(data);
  },

  async create(payload: ReviewPayload): Promise<Review> {
    if (payload.photos && payload.photos.length > 0) {
      const formData = new FormData();
      formData.append("appointment_id", String(payload.appointment_id));
      formData.append("rating", String(payload.rating));
      formData.append("comment", payload.comment);
      payload.photos.forEach((photo, idx) => {
        formData.append("review_photos", {
          uri: photo.uri,
          name: photo.name ?? `review-${idx}.jpg`,
          type: photo.type ?? "image/jpeg",
        } as unknown as Blob);
      });
      const { data } = await apiClient.post<Record<string, unknown>>("/reviews/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return normalizeReview(data);
    }

    const { data } = await apiClient.post<Record<string, unknown>>("/reviews/", {
      appointment_id: payload.appointment_id,
      rating: payload.rating,
      comment: payload.comment,
    });
    return normalizeReview(data);
  },
};
