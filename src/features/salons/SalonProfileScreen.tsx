import React, { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActivityIndicator, Button, Surface, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { resolveImageSource } from "@/assets/salonImages";
import { AvatarBadge } from "@/components/AvatarBadge";
import { ErrorBanner } from "@/components/ErrorBanner";
import { GenderBadge } from "@/components/GenderBadge";
import { SectionHeader } from "@/components/SectionHeader";
import { ServiceRow } from "@/components/ServiceRow";
import { StarRating } from "@/components/StarRating";
import { useBookingDraftStore } from "@/store/bookingDraftStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { brandColors, fontFamilies } from "@/theme/tokens";
import type { StaffProfile } from "@/types/models";
import { toNumber } from "@/utils/booking";
import { formatDuration, formatPrice } from "@/utils/format";
import { openExternalMaps } from "@/utils/maps";
import { StaffPortfolioModal } from "./StaffPortfolioModal";
import { useSalonDetailQuery, useSalonReviewsQuery } from "./useSalons";

interface SalonProfileScreenProps {
  salonId: number;
}

export function SalonProfileScreen({ salonId }: SalonProfileScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const locale = usePreferencesStore((s) => s.locale);

  const salonQuery = useSalonDetailQuery(salonId);
  const reviewsQuery = useSalonReviewsQuery(salonId);

  const setSalon = useBookingDraftStore((s) => s.setSalon);
  const selectedServices = useBookingDraftStore((s) => s.selectedServices);
  const toggleService = useBookingDraftStore((s) => s.toggleService);
  const getTotals = useBookingDraftStore((s) => s.getTotals);

  const [portfolioStaff, setPortfolioStaff] = useState<StaffProfile | null>(null);
  const [todayDow] = useState(() => {
    const d = new Date().getDay();
    return d === 0 ? 6 : d - 1;
  });

  useEffect(() => {
    if (salonId > 0) {
      setSalon(salonId);
    }
  }, [salonId, setSalon]);

  if (salonQuery.isLoading) {
    return <ActivityIndicator size="large" style={styles.loader} />;
  }

  const salon = salonQuery.data;
  if (!salon) {
    return (
      <View style={styles.padded}>
        <ErrorBanner
          message={salonQuery.error ? normalizeApiError(salonQuery.error).message : t("common.noResults")}
          onRetry={() => void salonQuery.refetch()}
        />
      </View>
    );
  }

  const totals = getTotals();
  const reviews = reviewsQuery.data ?? [];
  const photos = [
    ...(salon.cover_photo_url ? [{ id: 0, image_url: salon.cover_photo_url }] : []),
    ...(salon.photos ?? []),
  ];

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {photos.length > 0 ? (
          <View style={styles.heroWrap}>
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
              {photos.map((p) => {
                const src = resolveImageSource(p.image_url);
                return src ? (
                  <Image
                    key={p.id}
                    source={src}
                    style={[styles.hero, { width: Math.max(width, 320) }]}
                    resizeMode="cover"
                  />
                ) : null;
              })}
            </ScrollView>
            {photos.length > 1 ? (
              <View style={styles.photoCounter}>
                <Text variant="labelSmall" style={styles.photoCounterText}>
                  1 / {photos.length}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <View
          style={[
            styles.titleSection,
            {
              backgroundColor: theme.colors.surface,
              borderBottomColor: theme.colors.outlineVariant,
            },
          ]}
        >
          <View style={styles.titleRow}>
            <Text variant="headlineSmall" style={[styles.heading, styles.flex, { color: theme.colors.onSurface }]}>
              {salon.name}
            </Text>
            <GenderBadge value={salon.gender_type} />
          </View>

          <View style={styles.ratingRow}>
            <View
              style={[
                styles.liveDot,
                { backgroundColor: theme.dark ? brandColors.successDark : brandColors.success },
              ]}
            />
            <StarRating rating={salon.avg_rating} />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              ({reviews.length} {t("salon.reviews").toLowerCase()})
            </Text>
          </View>

          {salon.description ? (
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {salon.description}
            </Text>
          ) : null}

          <View style={styles.infoLine}>
            <MaterialCommunityIcons
              name="map-marker-outline"
              size={15}
              color={theme.colors.onSurfaceVariant}
            />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, flex: 1 }}>
              {salon.address}, {salon.city}
            </Text>
          </View>
          <View style={styles.infoLine}>
            <MaterialCommunityIcons
              name="phone-outline"
              size={15}
              color={theme.colors.onSurfaceVariant}
            />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {salon.phone}
            </Text>
          </View>

          {salon.latitude && salon.longitude ? (
            <Button
              mode="outlined"
              icon="map-marker-outline"
              onPress={() =>
                void openExternalMaps(toNumber(salon.latitude), toNumber(salon.longitude), salon.name)
              }
              style={[styles.mapBtn, { borderColor: theme.colors.outlineVariant }]}
            >
              {t("common.openInMaps")}
            </Button>
          ) : null}
        </View>

        <View
          style={[
            styles.blockSection,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.outlineVariant,
            },
          ]}
        >
          <SectionHeader title={t("salon.services")} />
          {(salon.services ?? []).map((svc) => (
            <ServiceRow
              key={svc.id}
              service={svc}
              selected={selectedServices.some((s) => s.id === svc.id)}
              onToggle={() => toggleService(svc, salon.staff)}
            />
          ))}
        </View>

        <View style={styles.section}>
          <SectionHeader title={t("salon.specialists")} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {(salon.staff ?? []).map((sp) => (
              <TouchableOpacity
                key={sp.id}
                activeOpacity={0.8}
                onPress={() => setPortfolioStaff(sp)}
                testID={`staff-card-${sp.id}`}
                style={[
                  styles.staffTile,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.outlineVariant,
                  },
                ]}
              >
                <AvatarBadge name={sp.full_name} size={42} tone="primary" />
                <Text
                  variant="titleSmall"
                  style={[styles.semi, { color: theme.colors.onSurface }]}
                  numberOfLines={1}
                >
                  {sp.full_name}
                </Text>
                <Text
                  variant="bodySmall"
                  numberOfLines={2}
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {sp.specialization}
                </Text>
                <StarRating rating={sp.avg_rating} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View
          style={[
            styles.blockSection,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.outlineVariant,
            },
          ]}
        >
          <SectionHeader title={t("salon.operatingHours")} />
          {(salon.operating_hours ?? []).map((oh) => {
            const isToday = oh.day_of_week === todayDow;
            return (
              <View
                key={oh.id}
                style={[
                  styles.hourRow,
                  isToday ? { backgroundColor: theme.colors.surfaceVariant, borderRadius: 8 } : null,
                ]}
              >
                <Text
                  variant="bodyMedium"
                  style={isToday ? [styles.semi, { color: theme.colors.onSurface }] : undefined}
                >
                  {t(`common.days.${oh.day_of_week}`)}
                </Text>
                <Text
                  variant="bodyMedium"
                  style={isToday ? [styles.semi, { color: theme.colors.onSurface }] : undefined}
                >
                  {oh.is_closed ? t("common.closed") : `${oh.open_time} – ${oh.close_time}`}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.section}>
          <SectionHeader title={t("salon.reviews")} />
          {reviews.length === 0 ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t("salon.noReviews")}
            </Text>
          ) : (
            reviews.map((rev) => (
              <View
                key={rev.id}
                style={[
                  styles.reviewRow,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.outlineVariant,
                  },
                ]}
              >
                <View style={styles.reviewHeader}>
                  <View style={styles.reviewerRow}>
                    <AvatarBadge name={rev.customer_name ?? "Customer"} size={30} tone="neutral" />
                    <Text variant="labelLarge" style={styles.semi}>
                      {rev.customer_name ?? "Customer"}
                    </Text>
                  </View>
                  <StarRating rating={rev.rating} />
                </View>
                <Text variant="bodyMedium">{rev.comment}</Text>
                {rev.photos.length > 0 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.revPhotos}>
                    {rev.photos.map((p) => {
                      const revSrc = resolveImageSource(p.image_url);
                      return revSrc ? (
                        <Image key={p.id} source={revSrc} style={styles.revImg} resizeMode="cover" />
                      ) : null;
                    })}
                  </ScrollView>
                ) : null}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {selectedServices.length > 0 ? (
        <Surface
          style={[
            styles.stickyBar,
            { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outlineVariant },
          ]}
          elevation={3}
        >
          <View style={styles.stickySummaryCol}>
            <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {selectedServices.length} · {formatDuration(totals.totalDurationMinutes, locale)}
            </Text>
            <Text variant="titleLarge" style={[styles.heading, { color: theme.colors.onSurface }]}>
              {t("salon.selectedSummary", {
                count: selectedServices.length,
                duration: formatDuration(totals.totalDurationMinutes, locale),
                price: formatPrice(totals.estimatedTotalPrice),
              })}
            </Text>
          </View>
          <Button
            mode="contained"
            onPress={() => router.push(`/(customer)/booking/${salon.id}`)}
            style={styles.bookBtn}
            testID="salon-book-cta"
          >
            {t("salon.bookNow")}
          </Button>
        </Surface>
      ) : null}

      <StaffPortfolioModal staff={portfolioStaff} onDismiss={() => setPortfolioStaff(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loader: { marginTop: 60 },
  padded: { padding: 16 },
  scrollContent: { paddingBottom: 112, gap: 14 },
  heroWrap: { position: "relative" },
  hero: { height: 248 },
  photoCounter: {
    position: "absolute",
    right: 12,
    bottom: 12,
    backgroundColor: "rgba(15, 15, 16, 0.78)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  photoCounterText: { color: "#FFFFFF", fontFamily: fontFamilies.semiBold },
  titleSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    gap: 8,
  },
  blockSection: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  section: { paddingHorizontal: 16, gap: 10 },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.3 },
  semi: { fontFamily: fontFamilies.semiBold },
  liveDot: { width: 7, height: 7, borderRadius: 3.5 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  mapBtn: { alignSelf: "flex-start", marginTop: 4, borderRadius: 10 },
  hourRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 5, paddingHorizontal: 8 },
  staffTile: {
    width: 168,
    marginRight: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  reviewRow: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 8, marginBottom: 4 },
  reviewHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  reviewerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  revPhotos: { marginTop: 4 },
  revImg: { width: 76, height: 76, borderRadius: 10, marginRight: 8 },
  stickyBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  stickySummaryCol: { flex: 1, gap: 2 },
  bookBtn: { borderRadius: 12 },
});
