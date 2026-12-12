import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { favoritesApi } from "@/api/favorites";
import { notificationsApi } from "@/api/notifications";
import { reviewsApi } from "@/api/reviews";
import { salonsApi } from "@/api/salons";
import type { Salon, SalonFilterParams } from "@/types/models";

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

export function useFavoritesQuery() {
  return useQuery({
    queryKey: ["favorites"],
    queryFn: () => favoritesApi.list(),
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
      await queryClient.cancelQueries({ queryKey: ["salons"] });
      const prevLists = queryClient.getQueriesData<Salon[]>({ queryKey: ["salons"] });
      queryClient.setQueriesData<Salon[]>({ queryKey: ["salons"] }, (old) =>
        old?.map((s) => (s.id === salonId ? { ...s, is_favorite: !isFavorite } : s)),
      );
      return { prevLists };
    },
    onError: (_err, _vars, context) => {
      if (context?.prevLists) {
        for (const [key, data] of context.prevLists) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: (_data, _err, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
      void queryClient.invalidateQueries({ queryKey: ["salon", vars.salonId] });
      void queryClient.invalidateQueries({ queryKey: ["favorites"] });
    },
  });
}
