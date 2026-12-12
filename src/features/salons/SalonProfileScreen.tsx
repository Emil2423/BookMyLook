import React, { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActivityIndicator, Button, Card, Surface, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { AvatarBadge } from "@/components/AvatarBadge";
import { ErrorBanner } from "@/components/ErrorBanner";
import { GenderBadge } from "@/components/GenderBadge";
import { SectionHeader } from "@/components/SectionHeader";
import { ServiceRow } from "@/components/ServiceRow";
import { StarRating } from "@/components/StarRating";
import { normalizeApiError } from "@/api/errors";
import { useBookingDraftStore } from "@/store/bookingDraftStore";
import { usePreferencesStore } from "@/store/preferencesStore";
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
              {photos.map((p) => (
                <Image
                  key={p.id}
                  source={{ uri: p.image_url }}
                  style={[styles.hero, { width: Math.max(width, 320) }]}
                />
              ))}
            </ScrollView>
            {photos.length > 1 ? (
              <View style={styles.photoCounter}>
                <MaterialCommunityIcons name="image-multiple-outline" size={14} color="#FFFFFF" />
                <Text variant="labelSmall" style={styles.photoCounterText}>
                  {photos.length}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <Surface
          style={[
            styles.cardSection,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
          ]}
          elevation={1}
        >
          <View style={styles.titleRow}>
            <Text variant="headlineSmall" style={[styles.bold, styles.flex]}>
              {salon.name}
            </Text>
            <GenderBadge value={salon.gender_type} />
          </View>

          <View style={styles.ratingRow}>
            <StarRating rating={salon.avg_rating} />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              ({reviews.length} {t("salon.reviews").toLowerCase()})
            </Text>
          </View>

          {salon.description ? <Text variant="bodyMedium">{salon.description}</Text> : null}

          <View style={styles.infoLine}>
            <MaterialCommunityIcons
              name="map-marker-outline"
              size={16}
              color={theme.colors.onSurfaceVariant}
            />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, flex: 1 }}>
              {salon.address}, {salon.city}
            </Text>
          </View>
          <View style={styles.infoLine}>
            <MaterialCommunityIcons
              name="phone-outline"
              size={16}
              color={theme.colors.onSurfaceVariant}
            />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {salon.phone}
            </Text>
          </View>

          {salon.latitude && salon.longitude ? (
            <Button
              mode="outlined"
              icon="map-marker"
              onPress={() =>
                void openExternalMaps(toNumber(salon.latitude), toNumber(salon.longitude), salon.name)
              }
              style={styles.mapBtn}
            >
              {t("common.openInMaps")}
            </Button>
          ) : null}
        </Surface>

        <Surface
          style={[
            styles.cardSection,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
          ]}
          elevation={1}
        >
          <SectionHeader title={t("salon.operatingHours")} />
          {(salon.operating_hours ?? []).map((oh) => {
            const isToday = oh.day_of_week === todayDow;
            return (
              <View
                key={oh.id}
                style={[
                  styles.hourRow,
                  isToday ? [styles.todayRow, { backgroundColor: theme.colors.primaryContainer }] : null,
                ]}
              >
                <Text
                  variant="bodyMedium"
                  style={isToday ? { fontWeight: "700", color: theme.colors.onPrimaryContainer } : undefined}
                >
                  {t(`common.days.${oh.day_of_week}`)}
                </Text>
                <Text
                  variant="bodyMedium"
                  style={isToday ? { fontWeight: "700", color: theme.colors.onPrimaryContainer } : undefined}
                >
                  {oh.is_closed ? t("common.closed") : `${oh.open_time} – ${oh.close_time}`}
                </Text>
              </View>
            );
          })}
        </Surface>

        <View style={styles.section}>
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
              <Card
                key={sp.id}
                style={[styles.staffCard, { borderColor: theme.colors.outlineVariant }]}
                onPress={() => setPortfolioStaff(sp)}
                testID={`staff-card-${sp.id}`}
              >
                <Card.Content style={styles.staffContent}>
                  <AvatarBadge name={sp.full_name} size={42} tone="secondary" />
                  <Text variant="titleSmall" style={styles.bold} numberOfLines={1}>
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
                </Card.Content>
              </Card>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <SectionHeader title={t("salon.reviews")} />
          {reviews.length === 0 ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t("salon.noReviews")}
            </Text>
          ) : (
            reviews.map((rev) => (
              <Surface
                key={rev.id}
                style={[
                  styles.reviewCard,
                  { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
                ]}
                elevation={1}
              >
                <View style={styles.reviewHeader}>
                  <View style={styles.reviewerRow}>
                    <AvatarBadge name={rev.customer_name ?? "Customer"} size={32} tone="neutral" />
                    <Text variant="labelLarge" style={styles.bold}>
                      {rev.customer_name ?? "Customer"}
                    </Text>
                  </View>
                  <StarRating rating={rev.rating} />
                </View>
                <Text variant="bodyMedium">{rev.comment}</Text>
                {rev.photos.length > 0 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.revPhotos}>
                    {rev.photos.map((p) => (
                      <Image key={p.id} source={{ uri: p.image_url }} style={styles.revImg} />
                    ))}
                  </ScrollView>
                ) : null}
              </Surface>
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
          elevation={4}
        >
          <View style={styles.stickyRow}>
            <Text variant="labelLarge" style={[styles.bold, styles.flex]}>
              {t("salon.selectedSummary", {
                count: selectedServices.length,
                duration: formatDuration(totals.totalDurationMinutes, locale),
                price: formatPrice(totals.estimatedTotalPrice),
              })}
            </Text>
          </View>
          <Button
            mode="contained"
            icon="calendar-arrow-right"
            onPress={() => router.push(`/(customer)/booking/${salon.id}`)}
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
  scrollContent: { paddingBottom: 112, gap: 12 },
  heroWrap: { position: "relative" },
  hero: { height: 224 },
  photoCounter: {
    position: "absolute",
    right: 12,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(20, 16, 22, 0.78)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  photoCounterText: { color: "#FFFFFF", fontWeight: "700" },
  cardSection: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
  },
  section: { paddingHorizontal: 16, gap: 10 },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  bold: { fontWeight: "700" },
  mapBtn: { alignSelf: "flex-start", marginTop: 4 },
  hourRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3, paddingHorizontal: 8 },
  todayRow: { borderRadius: 8, paddingVertical: 5 },
  staffCard: { width: 172, marginRight: 10, borderRadius: 16, borderWidth: 1 },
  staffContent: { gap: 6 },
  reviewCard: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 8, marginBottom: 4 },
  reviewHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  reviewerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  revPhotos: { marginTop: 4 },
  revImg: { width: 76, height: 76, borderRadius: 10, marginRight: 8 },
  stickyBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 14,
    gap: 8,
    borderTopWidth: 1,
  },
  stickyRow: { flexDirection: "row", alignItems: "center" },
});
