import type { PaginatedResponse, Review, ReviewPayload } from "@/types/models";
import { apiClient } from "./client";
import { unwrapList } from "./unwrap";

export const reviewsApi = {
  async listBySalon(salonId: number): Promise<Review[]> {
    const { data } = await apiClient.get<Review[] | PaginatedResponse<Review>>(
      `/salons/${salonId}/reviews/`,
    );
    return unwrapList(data);
  },

  async create(payload: ReviewPayload): Promise<Review> {
    if (payload.photos && payload.photos.length > 0) {
      const formData = new FormData();
      formData.append("appointment_id", String(payload.appointment_id));
      formData.append("rating", String(payload.rating));
      formData.append("comment", payload.comment);
      payload.photos.forEach((photo, idx) => {
        formData.append("photos", {
          uri: photo.uri,
          name: photo.name ?? `review-${idx}.jpg`,
          type: photo.type ?? "image/jpeg",
        } as unknown as Blob);
      });
      const { data } = await apiClient.post<Review>("/reviews/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return data;
    }

    const { data } = await apiClient.post<Review>("/reviews/", {
      appointment_id: payload.appointment_id,
      rating: payload.rating,
      comment: payload.comment,
    });
    return data;
  },
};
