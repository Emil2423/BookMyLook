import React from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { ActivityIndicator, Chip, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { SalonCard } from "@/components/SalonCard";
import { normalizeApiError } from "@/api/errors";
import { useFavoritesQuery, useToggleFavoriteMutation } from "./useSalons";

export function FavoritesScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const query = useFavoritesQuery();
  const toggleFav = useToggleFavoriteMutation();

  const items = (query.data ?? []).filter((f) => Boolean(f.salon));

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.heading}>
          {t("favorites.title")}
        </Text>
        <Chip compact icon="heart">
          {items.length}
        </Chip>
      </View>

      <ErrorBanner
        message={query.error ? normalizeApiError(query.error).message : null}
        onRetry={() => void query.refetch()}
      />

      {query.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.salon_id)}
          onRefresh={() => void query.refetch()}
          refreshing={query.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) =>
            item.salon ? (
              <SalonCard
                salon={{ ...item.salon, is_favorite: true }}
                onPress={() => router.push(`/(customer)/salon/${item.salon_id}`)}
                onToggleFavorite={() =>
                  toggleFav.mutate({ salonId: item.salon_id, isFavorite: true })
                }
              />
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon="heart-outline"
              title={t("favorites.emptyTitle")}
              subtitle={t("favorites.emptySubtitle")}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  heading: { fontWeight: "800" },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24 },
});
