import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { favoritesApi } from "@/api/favorites";
import { notificationsApi } from "@/api/notifications";
import { reviewsApi } from "@/api/reviews";
import { salonsApi } from "@/api/salons";
import { IS_TEST_ENV } from "@/components/motion";
import type { Favorite, Salon, SalonFilterParams } from "@/types/models";

export function useCategoriesQuery() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => salonsApi.getCategories(),
  });
}

export function useSalonsQuery(filters: SalonFilterParams) {
  return useQuery({
    queryKey: ["salons", filters],
    queryFn: () => salonsApi.list(filters),
  });
}

export function useSalonDetailQuery(salonId: number) {
  return useQuery({
    queryKey: ["salon", salonId],
    queryFn: () => salonsApi.getById(salonId),
    enabled: salonId > 0,
  });
}

export function useSalonReviewsQuery(salonId: number) {
  return useQuery({
    queryKey: ["salon", salonId, "reviews"],
    queryFn: () => reviewsApi.listBySalon(salonId),
    enabled: salonId > 0,
  });
}

export function useSalonReviewSummaryQuery(salonId: number, expectedReviewCount?: number) {
  return useQuery({
    queryKey: ["salon", salonId, "review-summary"],
    queryFn: () => reviewsApi.getSalonSummary(salonId),
    enabled: salonId > 0,
    staleTime: 0,
    retry: false,
    refetchInterval: (query) => {
      if (IS_TEST_ENV) return false;
      if (expectedReviewCount === undefined || expectedReviewCount <= 0) return false;
      return (query.state.data?.review_count ?? 0) !== expectedReviewCount ? 4000 : false;
    },
  });
}

export function useFavoritesQuery(enabled = true) {
  return useQuery({
    queryKey: ["favorites"],
    queryFn: () => favoritesApi.list(),
    enabled,
  });
}

export function useUnreadNotificationsCount() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsApi.list(),
    select: (items) => items.filter((n) => !n.is_read).length,
  });
}

export function useToggleFavoriteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ salonId, isFavorite }: { salonId: number; isFavorite: boolean }) => {
      if (isFavorite) {
        await favoritesApi.remove(salonId);
      } else {
        await favoritesApi.add(salonId);
      }
    },
    onMutate: async ({ salonId, isFavorite }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ["salons"] }),
        queryClient.cancelQueries({ queryKey: ["favorites"] }),
      ]);
      const prevLists = queryClient.getQueriesData<Salon[]>({ queryKey: ["salons"] });
      const prevFavorites = queryClient.getQueryData<Favorite[]>(["favorites"]);

      let matchedSalon: Salon | undefined;
      for (const [, list] of prevLists) {
        matchedSalon = list?.find((s) => s.id === salonId);
        if (matchedSalon) break;
      }

      queryClient.setQueriesData<Salon[]>({ queryKey: ["salons"] }, (old) =>
        old?.map((s) => (s.id === salonId ? { ...s, is_favorite: !isFavorite } : s)),
      );
      queryClient.setQueryData<Favorite[]>(["favorites"], (old) => {
        if (!old) return old;
        if (isFavorite) {
          return old.filter((f) => f.salon_id !== salonId);
        }
        if (old.some((f) => f.salon_id === salonId)) {
          return old;
        }
        return [
          {
            customer_id: 0,
            salon_id: salonId,
            created_at: new Date().toISOString(),
            salon: matchedSalon ? { ...matchedSalon, is_favorite: true } : undefined,
          },
          ...old,
        ];
      });

      return { prevLists, prevFavorites };
    },
    onError: (_err, _vars, context) => {
      if (context?.prevLists) {
        for (const [key, data] of context.prevLists) {
          queryClient.setQueryData(key, data);
        }
      }
      if (context?.prevFavorites !== undefined) {
        queryClient.setQueryData(["favorites"], context.prevFavorites);
      }
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
      void queryClient.invalidateQueries({ queryKey: ["salon", vars.salonId] });
      void queryClient.invalidateQueries({ queryKey: ["favorites"] });
    },
  });
}
