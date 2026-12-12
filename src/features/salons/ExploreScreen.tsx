import React, { useState } from "react";
import { FlatList, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActivityIndicator, IconButton, Searchbar, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { NotificationsBell } from "@/components/NotificationsBell";
import { SalonCard } from "@/components/SalonCard";
import { SalonMapView } from "@/components/SalonMapView";
import { normalizeApiError } from "@/api/errors";
import { useLocation } from "@/hooks/useLocation";
import { fontFamilies } from "@/theme/tokens";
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
          <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onSurface }]}>
            {t("tabs.customer.explore")}
          </Text>
          <View style={styles.cityRow}>
            <MaterialCommunityIcons
              name="map-marker-radius-outline"
              size={14}
              color={theme.colors.secondary}
            />
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
              Baku · {salons.length}
            </Text>
          </View>
        </View>
        <NotificationsBell
          unreadCount={unreadQuery.data ?? 0}
          onPress={() => router.push("/(customer)/notifications")}
        />
      </View>

      <View
        style={[
          styles.searchPill,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      >
        <Searchbar
          placeholder={t("explore.searchPlaceholder")}
          value={filters.search ?? ""}
          onChangeText={(text) => setFilters((prev) => ({ ...prev, search: text }))}
          style={styles.search}
          inputStyle={styles.searchInput}
          elevation={0}
          testID="explore-search-input"
        />
        <View style={[styles.filterDivider, { backgroundColor: theme.colors.outlineVariant }]} />
        <View style={styles.filterBtnWrap}>
          <IconButton
            icon="tune"
            size={20}
            iconColor={activeFilterCount > 0 ? theme.colors.secondary : theme.colors.onSurface}
            onPress={() => setFilterModalVisible(true)}
            testID="open-filters-btn"
            accessibilityLabel={t("common.filter")}
            style={styles.filterIconBtn}
          />
          {activeFilterCount > 0 ? (
            <View style={[styles.filterDot, { backgroundColor: theme.colors.secondary }]} />
          ) : null}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsRow}
      >
        {GENDER_OPTIONS.map((g) => {
          const selected = (filters.gender_type ?? "ALL") === g;
          return (
            <TouchableOpacity
              key={g}
              activeOpacity={0.78}
              onPress={() => setFilters((prev) => ({ ...prev, gender_type: g }))}
              testID={`gender-filter-${g}`}
              style={[
                styles.filterPill,
                selected
                  ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                  : {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.outlineVariant,
                    },
              ]}
            >
              <Text
                variant="labelLarge"
                style={{
                  color: selected ? theme.colors.onPrimary : theme.colors.onSurfaceVariant,
                }}
              >
                {g === "ALL" ? t("common.all") : t(`enums.gender.${g}`)}
              </Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          activeOpacity={0.78}
          disabled={locLoading}
          onPress={() => void handleUseLocation()}
          testID="use-my-location-btn"
          style={[
            styles.filterPill,
            styles.iconFilterPill,
            filters.lat
              ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
              : {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.outlineVariant,
                },
          ]}
        >
          <MaterialCommunityIcons
            name="crosshairs-gps"
            size={14}
            color={filters.lat ? theme.colors.onPrimary : theme.colors.onSurfaceVariant}
          />
          <Text
            variant="labelLarge"
            style={{
              color: filters.lat ? theme.colors.onPrimary : theme.colors.onSurfaceVariant,
            }}
          >
            {t("explore.useMyLocation")}
          </Text>
        </TouchableOpacity>

        {(categoriesQuery.data ?? []).map((cat) => {
          const selected = filters.category_id === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              activeOpacity={0.78}
              onPress={() =>
                setFilters((prev) => ({
                  ...prev,
                  category_id: prev.category_id === cat.id ? undefined : cat.id,
                }))
              }
              style={[
                styles.filterPill,
                selected
                  ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                  : {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.outlineVariant,
                    },
              ]}
            >
              <Text
                variant="labelLarge"
                style={{
                  color: selected ? theme.colors.onPrimary : theme.colors.onSurfaceVariant,
                }}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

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

      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => setViewMode((m) => (m === "list" ? "map" : "list"))}
        testID="toggle-map-view"
        style={[
          styles.floatingMapPill,
          { backgroundColor: theme.colors.primary },
        ]}
      >
        <MaterialCommunityIcons
          name={viewMode === "list" ? "map-outline" : "format-list-bulleted"}
          size={16}
          color={theme.colors.onPrimary}
        />
        <Text variant="labelLarge" style={{ color: theme.colors.onPrimary }}>
          {viewMode === "list" ? t("explore.mapView") : t("explore.listView")}
        </Text>
      </TouchableOpacity>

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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.4 },
  cityRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  searchPill: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    height: 48,
    marginBottom: 10,
    paddingRight: 6,
  },
  search: { flex: 1, backgroundColor: "transparent", height: 46 },
  searchInput: { minHeight: 44 },
  filterDivider: { width: 1, height: 24 },
  filterBtnWrap: { position: "relative" },
  filterIconBtn: { margin: 0 },
  filterDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  chipsScroll: { minHeight: 40, maxHeight: 46, flexGrow: 0, flexShrink: 0, marginBottom: 12 },
  chipsRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 2 },
  filterPill: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconFilterPill: { flexDirection: "row", gap: 6 },
  loader: { marginTop: 40 },
  listContent: { paddingBottom: 88 },
  floatingMapPill: {
    position: "absolute",
    bottom: 16,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
  },
});
