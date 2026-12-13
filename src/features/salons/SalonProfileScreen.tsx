import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { getFallbackSalonImage } from "@/assets/salonImages";
import { AppImage } from "@/components/AppImage";
import { AvatarBadge } from "@/components/AvatarBadge";
import { ErrorBanner } from "@/components/ErrorBanner";
import { GenderBadge } from "@/components/GenderBadge";
import { SectionHeader } from "@/components/SectionHeader";
import { ServiceRow } from "@/components/ServiceRow";
import { StarRating } from "@/components/StarRating";
import {
  FadeSlideIn,
  GlassSurface,
  IS_TEST_ENV,
  ResponsiveContainer,
  SPRING_GENTLE,
  SalonProfileSkeleton,
  ScalePressable,
  USE_NATIVE_DRIVER,
} from "@/components/motion";
import { useBookingDraftStore } from "@/store/bookingDraftStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { brandColors, fontFamilies, shadows } from "@/theme/tokens";
import type { StaffProfile } from "@/types/models";
import { toNumber } from "@/utils/booking";
import { formatDuration, formatPrice } from "@/utils/format";
import { openExternalMaps } from "@/utils/maps";
import { AiReviewSummaryCard } from "./AiReviewSummaryCard";
import { StaffPortfolioModal } from "./StaffPortfolioModal";
import {
  useSalonDetailQuery,
  useSalonReviewSummaryQuery,
  useSalonReviewsQuery,
} from "./useSalons";

interface SalonProfileScreenProps {
  salonId: number;
}

type SectionKey = "services" | "specialists" | "hours" | "reviews";

interface ScrollTarget {
  scrollTo?: (opts: { y?: number; animated?: boolean }) => void;
  getNode?: () => ScrollTarget | null | undefined;
  getScrollableNode?: () => { scrollTo?: (opts: { top?: number; behavior?: "smooth" | "auto" }) => void } | null | undefined;
}

export function SalonProfileScreen({ salonId }: SalonProfileScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const heroWidth = Math.min(Math.max(width, 320), 780);
  const locale = usePreferencesStore((s) => s.locale);

  const salonQuery = useSalonDetailQuery(salonId);
  const reviewsQuery = useSalonReviewsQuery(salonId);
  const reviewSummaryQuery = useSalonReviewSummaryQuery(salonId, reviewsQuery.data?.length);

  const setSalon = useBookingDraftStore((s) => s.setSalon);
  const selectedServices = useBookingDraftStore((s) => s.selectedServices);
  const toggleService = useBookingDraftStore((s) => s.toggleService);
  const getTotals = useBookingDraftStore((s) => s.getTotals);

  const [portfolioStaff, setPortfolioStaff] = useState<StaffProfile | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [activeSection, setActiveSection] = useState<SectionKey>("services");
  const [todayDow] = useState(() => {
    const d = new Date().getDay();
    return d === 0 ? 6 : d - 1;
  });

  const scrollRef = useRef<ScrollTarget | null>(null);
  const sectionYRef = useRef<Partial<Record<SectionKey, number>>>({});
  const isProgrammaticScrollRef = useRef(false);
  const programmaticTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [scrollY] = useState(() => new Animated.Value(0));
  const [stickyAnim] = useState(() => new Animated.Value(IS_TEST_ENV ? 1 : 0));

  useEffect(() => {
    if (salonId > 0) {
      setSalon(salonId);
    }
  }, [salonId, setSalon]);

  useEffect(() => {
    const subId = scrollY.addListener(({ value }) => {
      if (isProgrammaticScrollRef.current) return;
      const y = value + 40;
      const ordered: SectionKey[] = ["reviews", "hours", "specialists", "services"];
      let matched: SectionKey = "services";
      for (const key of ordered) {
        const offset = sectionYRef.current[key];
        if (offset !== undefined && y >= offset) {
          matched = key;
          break;
        }
      }
      setActiveSection((prev) => (prev === matched ? prev : matched));
    });
    return () => {
      scrollY.removeListener(subId);
      if (programmaticTimerRef.current) {
        clearTimeout(programmaticTimerRef.current);
      }
    };
  }, [scrollY]);

  const hasSelection = selectedServices.length > 0;
  useEffect(() => {
    if (IS_TEST_ENV) {
      stickyAnim.setValue(hasSelection ? 1 : 0);
      return;
    }
    const anim = Animated.spring(stickyAnim, {
      toValue: hasSelection ? 1 : 0,
      ...SPRING_GENTLE,
    });
    anim.start();
    return () => anim.stop();
  }, [hasSelection, stickyAnim]);

  if (salonQuery.isLoading) {
    return (
      <ResponsiveContainer maxWidth={780} fill>
        <SalonProfileSkeleton />
      </ResponsiveContainer>
    );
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

  const heroTranslateY = scrollY.interpolate({
    inputRange: [-100, 0, 280],
    outputRange: [-28, 0, 52],
    extrapolate: "clamp",
  });

  const handleGalleryScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const nextIdx = Math.max(0, Math.min(photos.length - 1, Math.round(offsetX / heroWidth)));
    if (nextIdx !== activePhotoIndex) {
      setActivePhotoIndex(nextIdx);
    }
  };

  const scrollToSection = (key: SectionKey) => {
    setActiveSection(key);
    if (!IS_TEST_ENV) {
      isProgrammaticScrollRef.current = true;
      if (programmaticTimerRef.current) {
        clearTimeout(programmaticTimerRef.current);
      }
      programmaticTimerRef.current = setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 450);
    }
    const targetY = sectionYRef.current[key];
    if (targetY !== undefined) {
      const y = Math.max(0, targetY - 12);
      const raw = scrollRef.current;
      const node = raw?.getNode?.() ?? raw;
      if (typeof node?.scrollTo === "function") {
        node.scrollTo({ y, animated: true });
      } else {
        node?.getScrollableNode?.()?.scrollTo?.({ top: y, behavior: "smooth" });
      }
    }
  };

  const sectionTabs: { key: SectionKey; label: string }[] = [
    { key: "services", label: t("salon.services") },
    { key: "specialists", label: t("salon.specialists") },
    { key: "hours", label: t("salon.operatingHours") },
    { key: "reviews", label: t("salon.reviews") },
  ];

  const stickyTranslateY = stickyAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [88, 0],
  });

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ResponsiveContainer maxWidth={780} fill>
        <Animated.ScrollView
          ref={scrollRef as never}
          testID="salon-profile-scroll"
          contentContainerStyle={styles.scrollContent}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: USE_NATIVE_DRIVER },
          )}
        >
          {photos.length > 0 ? (
            <Animated.View style={[styles.heroWrap, { transform: [{ translateY: heroTranslateY }] }]}>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={handleGalleryScroll}
                onScrollEndDrag={handleGalleryScroll}
              >
                {photos.map((p) => (
                  <AppImage
                    key={p.id}
                    uri={p.image_url}
                    fallbackSource={getFallbackSalonImage(salon.id)}
                    style={[styles.hero, { width: heroWidth }]}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>

              <LinearGradient
                colors={["transparent", "rgba(15, 15, 18, 0.52)"]}
                locations={[0.5, 1]}
                style={styles.heroScrim}
                pointerEvents="none"
              />

              {photos.length > 1 ? (
                <View style={styles.galleryControls} pointerEvents="none">
                  <View style={styles.dotsRow}>
                    {photos.map((p, idx) => (
                      <View
                        key={p.id}
                        style={[
                          styles.dot,
                          {
                            width: idx === activePhotoIndex ? 16 : 6,
                            backgroundColor:
                              idx === activePhotoIndex ? "#FFFFFF" : "rgba(255,255,255,0.5)",
                          },
                        ]}
                      />
                    ))}
                  </View>
                  <View style={styles.photoCounter}>
                    <Text variant="labelSmall" style={styles.photoCounterText}>
                      {activePhotoIndex + 1} / {photos.length}
                    </Text>
                  </View>
                </View>
              ) : null}
            </Animated.View>
          ) : null}

          <View
            style={[
              styles.titleSection,
              shadows.card,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
          >
            <View style={styles.titleRow}>
              <Text
                variant="headlineSmall"
                style={[styles.heading, styles.flex, { color: theme.colors.onSurface }]}
              >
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

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickTabsRow}
            >
              {sectionTabs.map((tabItem) => {
                const selected = activeSection === tabItem.key;
                return (
                  <ScalePressable
                    key={tabItem.key}
                    haptic="selection"
                    scaleTo={0.95}
                    onPress={() => scrollToSection(tabItem.key)}
                    testID={`section-tab-${tabItem.key}`}
                  >
                    <View
                      style={[
                        styles.quickTabPill,
                        selected
                          ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                          : {
                              backgroundColor: theme.colors.surfaceVariant,
                              borderColor: theme.colors.outlineVariant,
                            },
                      ]}
                    >
                      <Text
                        variant="labelMedium"
                        style={{
                          color: selected ? theme.colors.onPrimary : theme.colors.onSurfaceVariant,
                          fontFamily: fontFamilies.semiBold,
                        }}
                      >
                        {tabItem.label}
                      </Text>
                    </View>
                  </ScalePressable>
                );
              })}
            </ScrollView>
          </View>

          <View
            testID="salon-section-services"
            onLayout={(e) => {
              sectionYRef.current.services = e.nativeEvent.layout.y;
            }}
          >
            <FadeSlideIn delay={60} distance={12}>
              <View
                style={[
                  styles.blockSection,
                  shadows.card,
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
            </FadeSlideIn>
          </View>

          <View
            testID="salon-section-specialists"
            onLayout={(e) => {
              sectionYRef.current.specialists = e.nativeEvent.layout.y;
            }}
          >
            <FadeSlideIn delay={110} distance={12}>
              <View style={styles.section}>
                <SectionHeader title={t("salon.specialists")} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {(salon.staff ?? []).map((sp) => (
                    <ScalePressable
                      key={sp.id}
                      haptic="light"
                      scaleTo={0.96}
                      onPress={() => setPortfolioStaff(sp)}
                      testID={`staff-card-${sp.id}`}
                    >
                      <View
                        style={[
                          styles.staffTile,
                          shadows.card,
                          {
                            backgroundColor: theme.colors.surface,
                            borderColor: theme.colors.outlineVariant,
                          },
                        ]}
                      >
                        <AvatarBadge name={sp.full_name} size={44} tone="primary" />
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
                        <View style={styles.staffFooter}>
                          <StarRating rating={sp.avg_rating} />
                          <Text
                            variant="labelSmall"
                            style={{ color: theme.colors.secondary, fontFamily: fontFamilies.semiBold }}
                          >
                            {t("salon.viewWork")} →
                          </Text>
                        </View>
                      </View>
                    </ScalePressable>
                  ))}
                </ScrollView>
              </View>
            </FadeSlideIn>
          </View>

          <View
            testID="salon-section-hours"
            onLayout={(e) => {
              sectionYRef.current.hours = e.nativeEvent.layout.y;
            }}
          >
            <FadeSlideIn delay={150} distance={12}>
              <View
                style={[
                  styles.blockSection,
                  shadows.card,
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
                        isToday ? { backgroundColor: theme.colors.secondaryContainer, borderRadius: 10 } : null,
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
                        style={isToday ? [styles.semi, { color: theme.colors.secondary }] : undefined}
                      >
                        {oh.is_closed ? t("common.closed") : `${oh.open_time} – ${oh.close_time}`}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </FadeSlideIn>
          </View>

          <View
            testID="salon-section-reviews"
            onLayout={(e) => {
              sectionYRef.current.reviews = e.nativeEvent.layout.y;
            }}
          >
            <FadeSlideIn delay={190} distance={12}>
              <View style={styles.section}>
                <SectionHeader title={t("salon.reviews")} />
                <AiReviewSummaryCard summary={reviewSummaryQuery.data} />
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
                        shadows.card,
                        {
                          backgroundColor: theme.colors.surface,
                          borderColor: theme.colors.outlineVariant,
                        },
                      ]}
                    >
                      <View style={styles.reviewHeader}>
                        <View style={styles.reviewerRow}>
                          <AvatarBadge name={rev.customer_name ?? "Customer"} size={32} tone="neutral" />
                          <Text variant="labelLarge" style={styles.semi}>
                            {rev.customer_name ?? "Customer"}
                          </Text>
                        </View>
                        <StarRating rating={rev.rating} />
                      </View>
                      <Text variant="bodyMedium">{rev.comment}</Text>
                      {rev.photos.length > 0 ? (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.revPhotos}>
                          {rev.photos.map((p) => (
                            <AppImage
                              key={p.id}
                              uri={p.image_url}
                              fallbackSource={getFallbackSalonImage(p.id)}
                              style={styles.revImg}
                              resizeMode="cover"
                            />
                          ))}
                        </ScrollView>
                      ) : null}
                    </View>
                  ))
                )}
              </View>
            </FadeSlideIn>
          </View>
        </Animated.ScrollView>

        {hasSelection ? (
          <Animated.View
            style={[
              styles.stickyBarDock,
              {
                opacity: stickyAnim,
                transform: [{ translateY: stickyTranslateY }],
              },
            ]}
          >
            <GlassSurface
              intensity={72}
              tintOpacity={0.96}
              style={[
                styles.stickyBar,
                shadows.sheet,
                {
                  borderColor: theme.colors.outlineVariant,
                },
              ]}
            >
              <View
                style={styles.stickySummaryCol}
                accessibilityLabel={t("salon.selectedSummary", {
                  count: selectedServices.length,
                  duration: formatDuration(totals.totalDurationMinutes, locale),
                  price: formatPrice(totals.estimatedTotalPrice),
                })}
              >
                <Text
                  variant="labelSmall"
                  numberOfLines={1}
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {selectedServices.length} · {formatDuration(totals.totalDurationMinutes, locale)}
                </Text>
                <Text
                  variant="titleLarge"
                  numberOfLines={1}
                  style={[styles.heading, { color: theme.colors.onSurface }]}
                >
                  {formatPrice(totals.estimatedTotalPrice)}
                </Text>
              </View>
              <ScalePressable
                haptic="medium"
                scaleTo={0.96}
                onPress={() => router.push(`/(customer)/booking/${salon.id}`)}
                testID="salon-book-cta"
              >
                <View style={[styles.bookCtaBtn, { backgroundColor: theme.colors.primary }]}>
                  <Text variant="labelLarge" style={[styles.semi, { color: theme.colors.onPrimary }]}>
                    {t("salon.bookNow")}
                  </Text>
                  <MaterialCommunityIcons
                    name="arrow-right"
                    size={16}
                    color={theme.colors.onPrimary}
                  />
                </View>
              </ScalePressable>
            </GlassSurface>
          </Animated.View>
        ) : null}
      </ResponsiveContainer>

      <StaffPortfolioModal staff={portfolioStaff} onDismiss={() => setPortfolioStaff(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  padded: { padding: 16 },
  scrollContent: { paddingBottom: 118, gap: 16 },
  heroWrap: { position: "relative" },
  hero: { height: 268 },
  heroScrim: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  galleryControls: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 32,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dotsRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { height: 6, borderRadius: 3 },
  photoCounter: {
    backgroundColor: "rgba(17, 17, 19, 0.78)",
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  photoCounterText: { color: "#FAF8F5", fontFamily: fontFamilies.semiBold },
  titleSection: {
    marginTop: -20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 18,
    gap: 8,
  },
  quickTabsRow: { flexDirection: "row", gap: 8, paddingTop: 6 },
  quickTabPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  blockSection: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 20,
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
  mapBtn: { alignSelf: "flex-start", marginTop: 4, borderRadius: 12 },
  hourRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, paddingHorizontal: 10 },
  staffTile: {
    width: 176,
    marginRight: 10,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 6,
  },
  staffFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  reviewRow: { padding: 14, borderRadius: 18, borderWidth: 1, gap: 8, marginBottom: 4 },
  reviewHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  reviewerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  revPhotos: { marginTop: 4 },
  revImg: { width: 76, height: 76, borderRadius: 10, marginRight: 8 },
  stickyBarDock: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
  },
  stickyBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  stickySummaryCol: { flex: 1, gap: 2 },
  bookCtaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
  },
});
