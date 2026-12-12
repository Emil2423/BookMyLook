import React from "react";
import { FlatList, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { SalonCard } from "@/components/SalonCard";
import { FadeSlideIn, ResponsiveContainer, SalonCardSkeleton } from "@/components/motion";
import { fontFamilies } from "@/theme/tokens";
import { useFavoritesQuery, useToggleFavoriteMutation } from "./useSalons";

export function FavoritesScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 740;

  const query = useFavoritesQuery();
  const toggleFav = useToggleFavoriteMutation();

  const items = (query.data ?? []).filter((f) => Boolean(f.salon));

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ResponsiveContainer maxWidth={1040} fill style={styles.container}>
        <FadeSlideIn distance={8}>
          <View style={styles.header}>
            <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onSurface }]}>
              {t("favorites.title")}
            </Text>
            <View
              style={[
                styles.countPill,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
              ]}
            >
              <Text variant="labelLarge" style={{ color: theme.colors.onSurface }}>
                {items.length}
              </Text>
            </View>
          </View>
        </FadeSlideIn>

        <ErrorBanner
          message={query.error ? normalizeApiError(query.error).message : null}
          onRetry={() => void query.refetch()}
        />

        {query.isLoading ? (
          <ScrollView contentContainerStyle={styles.list}>
            <View style={isWide ? styles.skeletonGrid : undefined}>
              <View style={isWide ? styles.gridItem : undefined}>
                <SalonCardSkeleton />
              </View>
              <View style={isWide ? styles.gridItem : undefined}>
                <SalonCardSkeleton />
              </View>
            </View>
          </ScrollView>
        ) : (
          <FlatList
            key={isWide ? "fav-grid-2" : "fav-list-1"}
            data={items}
            numColumns={isWide ? 2 : 1}
            columnWrapperStyle={isWide ? styles.gridRow : undefined}
            keyExtractor={(item) => String(item.salon_id)}
            onRefresh={() => void query.refetch()}
            refreshing={query.isRefetching}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) =>
              item.salon ? (
                <View style={isWide ? styles.gridItem : undefined}>
                  <SalonCard
                    salon={{ ...item.salon, is_favorite: true }}
                    index={index}
                    onPress={() => router.push(`/(customer)/salon/${item.salon_id}`)}
                    onToggleFavorite={() =>
                      toggleFav.mutate({ salonId: item.salon_id, isFavorite: true })
                    }
                  />
                </View>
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
      </ResponsiveContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.4 },
  countPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  gridRow: { gap: 16 },
  gridItem: { flex: 1, maxWidth: "49%" },
  skeletonGrid: { flexDirection: "row", gap: 16 },
  list: { paddingBottom: 24 },
});
