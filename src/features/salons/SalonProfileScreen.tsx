import React, { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Card, Divider, Surface, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { ErrorBanner } from "@/components/ErrorBanner";
import { GenderBadge } from "@/components/GenderBadge";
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
  const locale = usePreferencesStore((s) => s.locale);

  const salonQuery = useSalonDetailQuery(salonId);
  const reviewsQuery = useSalonReviewsQuery(salonId);

  const setSalon = useBookingDraftStore((s) => s.setSalon);
  const selectedServices = useBookingDraftStore((s) => s.selectedServices);
  const toggleService = useBookingDraftStore((s) => s.toggleService);
  const getTotals = useBookingDraftStore((s) => s.getTotals);

  const [portfolioStaff, setPortfolioStaff] = useState<StaffProfile | null>(null);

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
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
            {photos.map((p) => (
              <Image key={p.id} source={{ uri: p.image_url }} style={styles.hero} />
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.section}>
          <View style={styles.titleRow}>
            <Text variant="headlineSmall" style={styles.bold}>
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
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {salon.address}, {salon.city} · {salon.phone}
          </Text>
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
        </View>

        <Divider />

        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.bold}>
            {t("salon.operatingHours")}
          </Text>
          {(salon.operating_hours ?? []).map((oh) => (
            <View key={oh.id} style={styles.hourRow}>
              <Text variant="bodyMedium">{t(`common.days.${oh.day_of_week}`)}</Text>
              <Text variant="bodyMedium">
                {oh.is_closed ? t("common.closed") : `${oh.open_time} – ${oh.close_time}`}
              </Text>
            </View>
          ))}
        </View>

        <Divider />

        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.bold}>
            {t("salon.services")}
          </Text>
          {(salon.services ?? []).map((svc) => (
            <ServiceRow
              key={svc.id}
              service={svc}
              selected={selectedServices.some((s) => s.id === svc.id)}
              onToggle={() => toggleService(svc, salon.staff)}
            />
          ))}
        </View>

        <Divider />

        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.bold}>
            {t("salon.specialists")}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {(salon.staff ?? []).map((sp) => (
              <Card
                key={sp.id}
                style={styles.staffCard}
                onPress={() => setPortfolioStaff(sp)}
                testID={`staff-card-${sp.id}`}
              >
                <Card.Content style={styles.staffContent}>
                  <Text variant="titleSmall" style={styles.bold}>
                    {sp.full_name}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {sp.specialization}
                  </Text>
                  <StarRating rating={sp.avg_rating} />
                </Card.Content>
              </Card>
            ))}
          </ScrollView>
        </View>

        <Divider />

        <View style={styles.section}>
          <Text variant="titleMedium" style={styles.bold}>
            {t("salon.reviews")}
          </Text>
          {reviews.length === 0 ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t("salon.noReviews")}
            </Text>
          ) : (
            reviews.map((rev) => (
              <Surface key={rev.id} style={styles.reviewCard} elevation={1}>
                <View style={styles.hourRow}>
                  <Text variant="labelLarge">{rev.customer_name ?? "Customer"}</Text>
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
        <Surface style={[styles.stickyBar, { backgroundColor: theme.colors.surface }]} elevation={4}>
          <Text variant="labelLarge" style={styles.bold}>
            {t("salon.selectedSummary", {
              count: selectedServices.length,
              duration: formatDuration(totals.totalDurationMinutes, locale),
              price: formatPrice(totals.estimatedTotalPrice),
            })}
          </Text>
          <Button
            mode="contained"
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
  scrollContent: { paddingBottom: 100 },
  hero: { width: 360, height: 210 },
  section: { padding: 16, gap: 8 },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  bold: { fontWeight: "700" },
  mapBtn: { alignSelf: "flex-start", marginTop: 4 },
  hourRow: { flexDirection: "row", justifyContent: "space-between" },
  staffCard: { width: 170, marginRight: 10 },
  staffContent: { gap: 4 },
  reviewCard: { padding: 12, borderRadius: 12, gap: 6, marginBottom: 8 },
  revPhotos: { marginTop: 4 },
  revImg: { width: 72, height: 72, borderRadius: 8, marginRight: 8 },
  stickyBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 14,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: "#E4DCE6",
  },
});
