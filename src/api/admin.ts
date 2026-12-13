import type { ReviewModerationStatus, SalonStatus } from "@/types/enums";
import type {
  AuditLog,
  FlaggedReview,
  PaginatedResponse,
  Salon,
  ServiceCategory,
  User,
} from "@/types/models";
import { apiClient } from "./client";
import { normalizeAuditLog, normalizeFlaggedReview, normalizeSalon } from "./normalizers";
import { unwrapList } from "./unwrap";

export const adminApi = {
  async listSalons(status: SalonStatus | "ALL" = "PENDING"): Promise<Salon[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >("/admin/salons/", {
      params: status === "ALL" ? undefined : { status },
    });
    return unwrapList(data).map(normalizeSalon);
  },

  async reviewSalon(
    salonId: number,
    payload: { status: SalonStatus; admin_note?: string },
  ): Promise<Salon> {
    const { data } = await apiClient.patch<Record<string, unknown>>(
      `/admin/salons/${salonId}/review/`,
      payload,
    );
    return normalizeSalon(data);
  },

  async listUsers(): Promise<User[]> {
    const { data } = await apiClient.get<User[] | PaginatedResponse<User>>("/admin/users/");
    return unwrapList(data);
  },

  async moderateUser(
    userId: number,
    payload: { is_active: boolean; reason?: string },
  ): Promise<User> {
    const { data } = await apiClient.patch<User>(`/admin/users/${userId}/moderate/`, payload);
    return data;
  },

  async getAuditLogs(): Promise<AuditLog[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >("/admin/audit-logs/");
    return unwrapList(data).map(normalizeAuditLog);
  },

  async listCategories(): Promise<ServiceCategory[]> {
    const { data } = await apiClient.get<ServiceCategory[] | PaginatedResponse<ServiceCategory>>(
      "/admin/categories/",
    );
    return unwrapList(data);
  },

  async createCategory(payload: {
    name: string;
    description?: string;
    is_active?: boolean;
  }): Promise<ServiceCategory> {
    const { data } = await apiClient.post<ServiceCategory>("/admin/categories/", payload);
    return data;
  },

  async updateCategory(
    categoryId: number,
    payload: Partial<Omit<ServiceCategory, "id">>,
  ): Promise<ServiceCategory> {
    const { data } = await apiClient.patch<ServiceCategory>(
      `/admin/categories/${categoryId}/`,
      payload,
    );
    return data;
  },

  async deleteCategory(categoryId: number): Promise<void> {
    await apiClient.delete(`/admin/categories/${categoryId}/`);
  },

  async listFlaggedReviews(
    status: ReviewModerationStatus | "ALL" = "PENDING_REVIEW",
  ): Promise<FlaggedReview[]> {
    const { data } = await apiClient.get<
      Record<string, unknown>[] | PaginatedResponse<Record<string, unknown>>
    >("/ai/admin/flagged-reviews/", {
      params: { status },
    });
    return unwrapList(data).map(normalizeFlaggedReview);
  },

  async moderateFlaggedReview(
    reviewId: number,
    payload: { moderation_status: "OK" | "HIDDEN"; note?: string },
  ): Promise<FlaggedReview> {
    const { data } = await apiClient.patch<Record<string, unknown>>(
      `/ai/admin/flagged-reviews/${reviewId}/`,
      payload,
    );
    return normalizeFlaggedReview(data);
  },
};
