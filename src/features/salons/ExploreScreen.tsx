import React, { useState } from "react";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActivityIndicator, Button, Chip, Searchbar, Surface, Text, useTheme } from "react-native-paper";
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

const GENDER_OPTIONS: (GenderType | "ALL")[] = ["ALL", "MEN", "WOMEN", "UNISEX"];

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

  const activeFilterCount = [
    filters.city,
    filters.min_price,
    filters.max_price,
    filters.min_rating,
    filters.radius_km,
  ].filter((v) => v !== undefined && v !== "").length;

  const apiErr = salonsQuery.error ? normalizeApiError(salonsQuery.error).message : null;
  const salons = salonsQuery.data ?? [];

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <View>
          <Text variant="headlineSmall" style={[styles.brand, { color: theme.colors.primary }]}>
            {t("common.appName")}
          </Text>
          <View style={styles.cityRow}>
            <MaterialCommunityIcons
              name="map-marker-radius-outline"
              size={14}
              color={theme.colors.secondary}
            />
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
              Baku · {salons.length} {t("explore.listView").toLowerCase()}
            </Text>
          </View>
        </View>
        <NotificationsBell
          unreadCount={unreadQuery.data ?? 0}
          onPress={() => router.push("/(customer)/notifications")}
        />
      </View>

      <Surface
        style={[
          styles.searchWrap,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
        ]}
        elevation={1}
      >
        <Searchbar
          placeholder={t("explore.searchPlaceholder")}
          value={filters.search ?? ""}
          onChangeText={(text) => setFilters((prev) => ({ ...prev, search: text }))}
          style={[styles.search, { backgroundColor: "transparent" }]}
          elevation={0}
          testID="explore-search-input"
        />
      </Surface>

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
          mode={activeFilterCount > 0 ? "contained-tonal" : "outlined"}
          icon="tune"
          onPress={() => setFilterModalVisible(true)}
          testID="open-filters-btn"
        >
          {activeFilterCount > 0
            ? `${t("common.filter")} (${activeFilterCount})`
            : t("common.filter")}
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
          mode={viewMode === "map" ? "contained-tonal" : "outlined"}
          icon={viewMode === "list" ? "map-outline" : "format-list-bulleted"}
          onPress={() => setViewMode((m) => (m === "list" ? "map" : "list"))}
          testID="toggle-map-view"
        >
          {viewMode === "list" ? t("explore.mapView") : t("explore.listView")}
        </Button>
      </View>

      <ErrorBanner message={locError} />
      <ErrorBanner message={apiErr} onRetry={() => void salonsQuery.refetch()} />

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
            <EmptyState
              icon="store-search-outline"
              title={t("explore.emptyTitle")}
              subtitle={t("explore.emptySubtitle")}
            />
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
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  brand: { fontWeight: "800", letterSpacing: 0.2 },
  cityRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  searchWrap: { borderRadius: 16, borderWidth: 1, marginBottom: 10 },
  search: { height: 48 },
  chipsScroll: { minHeight: 44, maxHeight: 48, flexGrow: 0, flexShrink: 0, marginBottom: 8 },
  chipsRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 2 },
  toolbar: { flexDirection: "row", gap: 8, marginBottom: 10, flexWrap: "wrap" },
  loader: { marginTop: 40 },
  listContent: { paddingBottom: 28 },
});
