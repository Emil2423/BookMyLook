import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApi } from "@/api/admin";
import type { ReviewModerationStatus, SalonStatus } from "@/types/enums";
import type { ServiceCategory } from "@/types/models";

export function useAdminSalonsQuery(status: SalonStatus | "ALL" = "PENDING") {
  return useQuery({
    queryKey: ["admin", "salons", status],
    queryFn: () => adminApi.listSalons(status),
  });
}

export function useReviewSalonMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      salonId,
      status,
      admin_note,
    }: {
      salonId: number;
      status: SalonStatus;
      admin_note?: string;
    }) => adminApi.reviewSalon(salonId, { status, admin_note }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
    },
  });
}

export function useAdminUsersQuery() {
  return useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => adminApi.listUsers(),
  });
}

export function useModerateUserMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      is_active,
      reason,
    }: {
      userId: number;
      is_active: boolean;
      reason?: string;
    }) => adminApi.moderateUser(userId, { is_active, reason }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function useAdminCategoriesQuery() {
  return useQuery({
    queryKey: ["admin", "categories"],
    queryFn: () => adminApi.listCategories(),
  });
}

export function useCreateCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; description?: string; is_active?: boolean }) =>
      adminApi.createCategory(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      void queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useUpdateCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      categoryId,
      payload,
    }: {
      categoryId: number;
      payload: Partial<Omit<ServiceCategory, "id">>;
    }) => adminApi.updateCategory(categoryId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      void queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useDeleteCategoryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (categoryId: number) => adminApi.deleteCategory(categoryId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      void queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useAuditLogsQuery() {
  return useQuery({
    queryKey: ["admin", "audit-logs"],
    queryFn: () => adminApi.getAuditLogs(),
  });
}

export function useAdminFlaggedReviewsQuery(
  status: ReviewModerationStatus | "ALL" = "PENDING_REVIEW",
) {
  return useQuery({
    queryKey: ["admin", "flagged-reviews", status],
    queryFn: () => adminApi.listFlaggedReviews(status),
  });
}

export function useModerateFlaggedReviewMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      reviewId,
      moderation_status,
      note,
    }: {
      reviewId: number;
      moderation_status: "OK" | "HIDDEN";
      note?: string;
    }) => adminApi.moderateFlaggedReview(reviewId, { moderation_status, note }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      void queryClient.invalidateQueries({ queryKey: ["salon"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}
