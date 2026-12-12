import React, { useState, type ComponentProps } from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { IconButton, Searchbar, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { NotificationsBell } from "@/components/NotificationsBell";
import { SalonCard } from "@/components/SalonCard";
import { SalonMapView } from "@/components/SalonMapView";
import {
  FadeSlideIn,
  ResponsiveContainer,
  SalonCardSkeleton,
  ScalePressable,
} from "@/components/motion";
import { useLocation } from "@/hooks/useLocation";
import { useAuthStore } from "@/store/authStore";
import { fontFamilies, shadows } from "@/theme/tokens";
import type { GenderType } from "@/types/enums";
import type { SalonFilterParams } from "@/types/models";
import { FilterSheet } from "./FilterSheet";
import {
  useCategoriesQuery,
  useFavoritesQuery,
  useSalonsQuery,
  useToggleFavoriteMutation,
  useUnreadNotificationsCount,
} from "./useSalons";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

const GENDER_OPTIONS: (GenderType | "ALL")[] = ["ALL", "MEN", "WOMEN", "UNISEX"];

function categoryIconName(name: string): IconName {
  const lower = name.toLowerCase();
  if (lower.includes("beard") || lower.includes("shave") || lower.includes("groom")) {
    return "face-man-shimmer-outline";
  }
  if (lower.includes("color") || lower.includes("dye") || lower.includes("makeup")) {
    return "palette-outline";
  }
  if (lower.includes("spa") || lower.includes("massage") || lower.includes("skin") || lower.includes("facial")) {
    return "spa-outline";
  }
  if (lower.includes("nail") || lower.includes("manicure")) {
    return "hand-heart-outline";
  }
  if (lower.includes("hair") || lower.includes("cut") || lower.includes("styling")) {
    return "content-cut";
  }
  return "star-four-points-outline";
}

export function ExploreScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 740;

  const { loading: locLoading, error: locError, requestLocation, clearLocation } = useLocation();

  const [filters, setFilters] = useState<SalonFilterParams>({ gender_type: "ALL" });
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const role = useAuthStore((s) => s.role);
  const categoriesQuery = useCategoriesQuery();
  const salonsQuery = useSalonsQuery(filters);
  const favoritesQuery = useFavoritesQuery(role === "CUSTOMER");
  const unreadQuery = useUnreadNotificationsCount();
  const favMutation = useToggleFavoriteMutation();

  const favoriteIds = new Set((favoritesQuery.data ?? []).map((f) => f.salon_id));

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
  const categories = categoriesQuery.data ?? [];

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ResponsiveContainer maxWidth={1040} fill style={styles.container}>
        <FadeSlideIn distance={8}>
          <View style={styles.header}>
            <View>
              <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onSurface }]}>
                {t("tabs.customer.explore")}
              </Text>
              <View style={styles.cityRow}>
                <View style={[styles.cityDot, { backgroundColor: theme.colors.secondary }]} />
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  Baku · {t("explore.venuesCount", { count: salons.length })}
                </Text>
              </View>
            </View>
            <NotificationsBell
              unreadCount={unreadQuery.data ?? 0}
              onPress={() => router.push("/(customer)/notifications")}
            />
          </View>
        </FadeSlideIn>

        <View
          style={[
            styles.searchPill,
            shadows.card,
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
          {activeFilterCount > 0 ? (
            <View style={[styles.activeBadgePill, { backgroundColor: theme.colors.secondaryContainer }]}>
              <Text variant="labelSmall" style={{ color: theme.colors.secondary, fontFamily: fontFamilies.semiBold }}>
                {t("explore.activeFilters", { count: activeFilterCount })}
              </Text>
            </View>
          ) : null}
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
              <ScalePressable
                key={g}
                haptic="selection"
                scaleTo={0.95}
                onPress={() => setFilters((prev) => ({ ...prev, gender_type: g }))}
                testID={`gender-filter-${g}`}
              >
                <View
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
                </View>
              </ScalePressable>
            );
          })}

          <ScalePressable
            haptic="selection"
            scaleTo={0.95}
            disabled={locLoading}
            onPress={() => void handleUseLocation()}
            testID="use-my-location-btn"
          >
            <View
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
            </View>
          </ScalePressable>
        </ScrollView>

        {categories.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoryScroll}
            contentContainerStyle={styles.chipsRow}
          >
            {categories.map((cat) => {
              const selected = filters.category_id === cat.id;
              return (
                <ScalePressable
                  key={cat.id}
                  haptic="selection"
                  scaleTo={0.95}
                  onPress={() =>
                    setFilters((prev) => ({
                      ...prev,
                      category_id: prev.category_id === cat.id ? undefined : cat.id,
                    }))
                  }
                >
                  <View
                    style={[
                      styles.categoryPill,
                      selected
                        ? {
                            backgroundColor: theme.colors.secondaryContainer,
                            borderColor: theme.colors.secondary,
                          }
                        : {
                            backgroundColor: theme.colors.surfaceVariant,
                            borderColor: theme.colors.outlineVariant,
                          },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={categoryIconName(cat.name)}
                      size={14}
                      color={selected ? theme.colors.secondary : theme.colors.onSurfaceVariant}
                    />
                    <Text
                      variant="labelMedium"
                      style={{
                        color: selected ? theme.colors.secondary : theme.colors.onSurfaceVariant,
                        fontFamily: fontFamilies.semiBold,
                      }}
                    >
                      {cat.name}
                    </Text>
                  </View>
                </ScalePressable>
              );
            })}
          </ScrollView>
        ) : null}

        <ErrorBanner message={locError} />
        <ErrorBanner message={apiErr} onRetry={() => void salonsQuery.refetch()} />

        {salonsQuery.isLoading ? (
          <ScrollView contentContainerStyle={styles.listContent}>
            <View style={isWide ? styles.skeletonGrid : undefined}>
              <View style={isWide ? styles.gridItem : undefined}>
                <SalonCardSkeleton />
              </View>
              <View style={isWide ? styles.gridItem : undefined}>
                <SalonCardSkeleton />
              </View>
            </View>
          </ScrollView>
        ) : viewMode === "map" ? (
          <ScrollView contentContainerStyle={styles.listContent}>
            <SalonMapView
              salons={salons}
              onSelectSalon={(id) => router.push(`/(customer)/salon/${id}`)}
            />
          </ScrollView>
        ) : (
          <FlatList
            key={isWide ? "grid-2" : "list-1"}
            data={salons}
            numColumns={isWide ? 2 : 1}
            columnWrapperStyle={isWide ? styles.gridRow : undefined}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            onRefresh={() => void salonsQuery.refetch()}
            refreshing={salonsQuery.isRefetching}
            renderItem={({ item, index }) => {
              const isFavorite = favoritesQuery.data
                ? favoriteIds.has(item.id)
                : Boolean(item.is_favorite);
              return (
                <View style={isWide ? styles.gridItem : undefined}>
                  <SalonCard
                    salon={{ ...item, is_favorite: isFavorite }}
                    index={index}
                    onPress={() => router.push(`/(customer)/salon/${item.id}`)}
                    onToggleFavorite={() =>
                      favMutation.mutate({ salonId: item.id, isFavorite })
                    }
                  />
                </View>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                icon="store-search-outline"
                title={t("explore.emptyTitle")}
                subtitle={t("explore.emptySubtitle")}
              />
            }
          />
        )}

        <View style={styles.floatingWrap}>
          <ScalePressable
            haptic="medium"
            scaleTo={0.94}
            onPress={() => setViewMode((m) => (m === "list" ? "map" : "list"))}
            testID="toggle-map-view"
          >
            <View
              style={[
                styles.floatingMapPill,
                shadows.floating,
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
            </View>
          </ScalePressable>
        </View>
      </ResponsiveContainer>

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
  root: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.5 },
  cityRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  cityDot: { width: 7, height: 7, borderRadius: 3.5 },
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
  activeBadgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginRight: 6,
  },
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
  chipsScroll: { minHeight: 40, maxHeight: 44, flexGrow: 0, flexShrink: 0, marginBottom: 8 },
  categoryScroll: { minHeight: 36, maxHeight: 40, flexGrow: 0, flexShrink: 0, marginBottom: 12 },
  chipsRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 2 },
  filterPill: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryPill: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  iconFilterPill: { flexDirection: "row", gap: 6 },
  gridRow: { gap: 16 },
  gridItem: { flex: 1, maxWidth: "49%" },
  skeletonGrid: { flexDirection: "row", gap: 16 },
  listContent: { paddingBottom: 92 },
  floatingWrap: {
    position: "absolute",
    bottom: 16,
    alignSelf: "center",
  },
  floatingMapPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
  },
});
