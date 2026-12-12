import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { resolveImageSource } from "@/assets/salonImages";
import { AnimatedHeartButton, FadeSlideIn, ScalePressable } from "@/components/motion";
import { brandColors, fontFamilies, shadows } from "@/theme/tokens";
import type { Salon } from "@/types/models";
import { toNumber } from "@/utils/booking";
import { formatDistanceKm, formatPrice } from "@/utils/format";
import { GenderBadge } from "./GenderBadge";

interface SalonCardProps {
  salon: Salon;
  onPress: () => void;
  onToggleFavorite?: () => void;
  index?: number;
}

export function SalonCard({ salon, onPress, onToggleFavorite, index = 0 }: SalonCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const ratingVal = toNumber(salon.avg_rating);
  const imgSource = resolveImageSource(salon.cover_photo_url);

  return (
    <FadeSlideIn delay={Math.min(index * 55, 220)} distance={14}>
      <View
        style={[
          styles.card,
          shadows.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      >
        <ScalePressable
          onPress={onPress}
          scaleTo={0.985}
          haptic="light"
          testID={`salon-card-${salon.id}`}
        >
          <View style={styles.mediaBox}>
            {imgSource ? (
              <Image source={imgSource} style={styles.cover} resizeMode="cover" />
            ) : (
              <View style={[styles.cover, { backgroundColor: theme.colors.surfaceVariant }]} />
            )}

            <LinearGradient
              colors={["transparent", "rgba(15, 15, 18, 0.56)"]}
              locations={[0.45, 1]}
              style={styles.scrim}
              pointerEvents="none"
            />

            <View style={styles.bottomOverlay} pointerEvents="none">
              {ratingVal >= 4.8 ? (
                <View style={styles.topRatedBadge}>
                  <MaterialCommunityIcons
                    name="star-four-points"
                    size={12}
                    color={brandColors.accentGoldDark}
                  />
                  <Text variant="labelSmall" style={styles.overlayBadgeText}>
                    {t("explore.topRated")}
                  </Text>
                </View>
              ) : (
                <View />
              )}

              {ratingVal > 0 ? (
                <View style={styles.ratingPill}>
                  <MaterialCommunityIcons
                    name="star"
                    size={13}
                    color={brandColors.accentGoldDark}
                  />
                  <Text variant="labelSmall" style={styles.ratingText}>
                    {ratingVal.toFixed(1)}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.metaBlock}>
            <Text
              variant="titleMedium"
              style={[styles.name, { color: theme.colors.onSurface }]}
              numberOfLines={1}
            >
              {salon.name}
            </Text>

            <View style={styles.addressRow}>
              <MaterialCommunityIcons
                name="map-marker-outline"
                size={14}
                color={theme.colors.onSurfaceVariant}
              />
              <Text
                variant="bodySmall"
                numberOfLines={1}
                style={[styles.addressText, { color: theme.colors.onSurfaceVariant }]}
              >
                {salon.address}, {salon.city}
                {salon.distance_km !== undefined ? ` · ${formatDistanceKm(salon.distance_km)}` : ""}
              </Text>
            </View>

            <View style={styles.footerRow}>
              {salon.min_price !== undefined ? (
                <Text
                  variant="bodyMedium"
                  style={[styles.priceText, { color: theme.colors.onSurface }]}
                >
                  {t("explore.fromPrice", { price: formatPrice(salon.min_price) })}
                </Text>
              ) : (
                <View />
              )}

              <View
                style={[
                  styles.bookMicroPill,
                  { backgroundColor: theme.colors.primaryContainer },
                ]}
              >
                <Text
                  variant="labelSmall"
                  style={[styles.bookMicroText, { color: theme.colors.onSurface }]}
                >
                  {t("explore.bookCta")}
                </Text>
                <MaterialCommunityIcons
                  name="arrow-right"
                  size={12}
                  color={theme.colors.onSurface}
                />
              </View>
            </View>
          </View>
        </ScalePressable>

        <View style={styles.topLeftOverlay} pointerEvents="none">
          <GenderBadge value={salon.gender_type} />
        </View>

        {onToggleFavorite ? (
          <View style={styles.topRightOverlay}>
            <AnimatedHeartButton
              isFavorite={Boolean(salon.is_favorite)}
              onPress={onToggleFavorite}
              testID={`fav-toggle-${salon.id}`}
              accessibilityLabel={`Favorite ${salon.name}`}
            />
          </View>
        ) : null}
      </View>
    </FadeSlideIn>
  );
}

const styles = StyleSheet.create({
  card: {
    position: "relative",
    marginBottom: 16,
    borderRadius: 20,
    borderWidth: 1,
    padding: 10,
  },
  mediaBox: {
    position: "relative",
    borderRadius: 14,
    overflow: "hidden",
    aspectRatio: 16 / 10,
    width: "100%",
  },
  cover: {
    width: "100%",
    height: "100%",
  },
  scrim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  topLeftOverlay: {
    position: "absolute",
    top: 20,
    left: 20,
    zIndex: 3,
  },
  topRightOverlay: {
    position: "absolute",
    top: 20,
    right: 20,
    zIndex: 4,
  },
  bottomOverlay: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topRatedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(17, 17, 19, 0.78)",
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  overlayBadgeText: {
    color: "#FAF8F5",
    fontFamily: fontFamilies.semiBold,
    fontSize: 11,
  },
  ratingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(17, 17, 19, 0.78)",
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  ratingText: {
    color: "#FAF8F5",
    fontFamily: fontFamilies.bold,
    fontSize: 12,
  },
  metaBlock: {
    paddingHorizontal: 6,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 5,
  },
  name: {
    fontFamily: fontFamilies.bold,
    letterSpacing: -0.2,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  addressText: {
    flex: 1,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  priceText: {
    fontFamily: fontFamilies.bold,
  },
  bookMicroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  bookMicroText: {
    fontFamily: fontFamilies.semiBold,
  },
});
