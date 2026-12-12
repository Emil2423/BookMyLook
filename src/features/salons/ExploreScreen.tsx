import React, { useState } from "react";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Chip, Searchbar, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { NotificationsBell } from "@/components/NotificationsBell";
import { SalonCard } from "@/components/SalonCard";
import { SalonMapView } from "@/components/SalonMapView";
import { normalizeApiError } from "@/api/errors";
import { useLocation } from "@/hooks/useLocation";
import type { GenderType } from "@/types/enums";
import type { SalonFilterParams } from "@/types/models";
import { FilterSheet } from "./FilterSheet";
import {
  useCategoriesQuery,
  useSalonsQuery,
  useToggleFavoriteMutation,
  useUnreadNotificationsCount,
} from "./useSalons";

const GENDER_OPTIONS: Array<GenderType | "ALL"> = ["ALL", "MEN", "WOMEN", "UNISEX"];

export function ExploreScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { loading: locLoading, error: locError, requestLocation, clearLocation } = useLocation();

  const [filters, setFilters] = useState<SalonFilterParams>({ gender_type: "ALL" });
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const categoriesQuery = useCategoriesQuery();
  const salonsQuery = useSalonsQuery(filters);
  const unreadQuery = useUnreadNotificationsCount();
  const favMutation = useToggleFavoriteMutation();

  const handleUseLocation = async () => {
    const resolved = await requestLocation();
    if (resolved) {
      setFilters((prev) => ({ ...prev, lat: resolved.lat, lng: resolved.lng }));
    }
  };

  const apiErr = salonsQuery.error ? normalizeApiError(salonsQuery.error).message : null;
  const salons = salonsQuery.data ?? [];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={[styles.brand, { color: theme.colors.primary }]}>
          {t("common.appName")}
        </Text>
        <NotificationsBell
          unreadCount={unreadQuery.data ?? 0}
          onPress={() => router.push("/(customer)/notifications")}
        />
      </View>

      <Searchbar
        placeholder={t("explore.searchPlaceholder")}
        value={filters.search ?? ""}
        onChangeText={(text) => setFilters((prev) => ({ ...prev, search: text }))}
        style={styles.search}
        testID="explore-search-input"
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsRow}
      >
        {GENDER_OPTIONS.map((g) => (
          <Chip
            key={g}
            selected={(filters.gender_type ?? "ALL") === g}
            onPress={() => setFilters((prev) => ({ ...prev, gender_type: g }))}
            testID={`gender-filter-${g}`}
          >
            {g === "ALL" ? t("common.all") : t(`enums.gender.${g}`)}
          </Chip>
        ))}

        {(categoriesQuery.data ?? []).map((cat) => (
          <Chip
            key={cat.id}
            selected={filters.category_id === cat.id}
            onPress={() =>
              setFilters((prev) => ({
                ...prev,
                category_id: prev.category_id === cat.id ? undefined : cat.id,
              }))
            }
          >
            {cat.name}
          </Chip>
        ))}
      </ScrollView>

      <View style={styles.toolbar}>
        <Button
          compact
          mode="outlined"
          icon="tune"
          onPress={() => setFilterModalVisible(true)}
          testID="open-filters-btn"
        >
          {t("common.filter")}
        </Button>
        <Button
          compact
          mode={filters.lat ? "contained-tonal" : "outlined"}
          icon="crosshairs-gps"
          loading={locLoading}
          onPress={() => void handleUseLocation()}
          testID="use-my-location-btn"
        >
          {t("explore.useMyLocation")}
        </Button>
        <Button
          compact
          mode="outlined"
          icon={viewMode === "list" ? "map-outline" : "format-list-bulleted"}
          onPress={() => setViewMode((m) => (m === "list" ? "map" : "list"))}
          testID="toggle-map-view"
        >
          {viewMode === "list" ? t("explore.mapView") : t("explore.listView")}
        </Button>
      </View>

      <ErrorBanner message={locError ?? apiErr} onRetry={() => void salonsQuery.refetch()} />

      {salonsQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : viewMode === "map" ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <SalonMapView
            salons={salons}
            onSelectSalon={(id) => router.push(`/(customer)/salon/${id}`)}
          />
        </ScrollView>
      ) : (
        <FlatList
          data={salons}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          onRefresh={() => void salonsQuery.refetch()}
          refreshing={salonsQuery.isRefetching}
          renderItem={({ item }) => (
            <SalonCard
              salon={item}
              onPress={() => router.push(`/(customer)/salon/${item.id}`)}
              onToggleFavorite={() =>
                favMutation.mutate({ salonId: item.id, isFavorite: Boolean(item.is_favorite) })
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState title={t("explore.emptyTitle")} subtitle={t("explore.emptySubtitle")} />
          }
        />
      )}

      <FilterSheet
        visible={filterModalVisible}
        filters={filters}
        onDismiss={() => setFilterModalVisible(false)}
        onApply={(next) => setFilters((prev) => ({ ...prev, ...next }))}
        onClear={() => {
          clearLocation();
          setFilters({ gender_type: "ALL" });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { fontWeight: "800" },
  search: { marginVertical: 10 },
  chipsScroll: { maxHeight: 44, marginBottom: 8 },
  chipsRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  toolbar: { flexDirection: "row", gap: 8, marginBottom: 10, flexWrap: "wrap" },
  loader: { marginTop: 40 },
  listContent: { paddingBottom: 24 },
});
