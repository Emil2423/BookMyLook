import React from "react";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { resolveImageSource } from "@/assets/salonImages";
import type { Salon } from "@/types/models";
import { fontFamilies } from "@/theme/tokens";
import { toNumber } from "@/utils/booking";
import { formatDistanceKm, formatPrice } from "@/utils/format";
import { GenderBadge } from "./GenderBadge";

interface SalonCardProps {
  salon: Salon;
  onPress: () => void;
  onToggleFavorite?: () => void;
}

export function SalonCard({ salon, onPress, onToggleFavorite }: SalonCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const ratingVal = toNumber(salon.avg_rating);
  const imgSource = resolveImageSource(salon.cover_photo_url);

  return (
    <View
      style={[
        styles.wrapper,
        { borderBottomColor: theme.colors.outlineVariant },
      ]}
    >
      <View style={styles.mediaBox}>
        <TouchableOpacity
          onPress={onPress}
          activeOpacity={0.86}
          testID={`salon-card-${salon.id}`}
        >
          {imgSource ? (
            <Image source={imgSource} style={styles.cover} resizeMode="cover" />
          ) : (
            <View style={[styles.cover, { backgroundColor: theme.colors.surfaceVariant }]} />
          )}
        </TouchableOpacity>

        <View style={styles.topLeftOverlay} pointerEvents="none">
          <GenderBadge value={salon.gender_type} />
        </View>

        {onToggleFavorite ? (
          <TouchableOpacity
            onPress={onToggleFavorite}
            activeOpacity={0.8}
            testID={`fav-toggle-${salon.id}`}
            accessibilityLabel={`Favorite ${salon.name}`}
            style={[
              styles.favBtn,
              {
                backgroundColor: theme.dark
                  ? "rgba(20, 20, 23, 0.9)"
                  : "rgba(255, 255, 255, 0.92)",
              },
            ]}
          >
            <MaterialCommunityIcons
              name={salon.is_favorite ? "heart" : "heart-outline"}
              size={18}
              color={salon.is_favorite ? theme.colors.secondary : theme.colors.onSurface}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.78}
        style={styles.metaBlock}
      >
        <View style={styles.titleRow}>
          <Text
            variant="titleMedium"
            style={[styles.name, { color: theme.colors.onSurface }]}
            numberOfLines={1}
          >
            {salon.name}
          </Text>
          {ratingVal > 0 ? (
            <View style={styles.ratingRow}>
              <MaterialCommunityIcons name="star" size={14} color={theme.colors.onSurface} />
              <Text
                variant="bodySmall"
                style={[styles.ratingText, { color: theme.colors.onSurface }]}
              >
                {ratingVal.toFixed(1)}
              </Text>
            </View>
          ) : null}
        </View>

        <Text
          variant="bodySmall"
          numberOfLines={1}
          style={{ color: theme.colors.onSurfaceVariant }}
        >
          {salon.address}, {salon.city}
          {salon.distance_km !== undefined ? ` · ${formatDistanceKm(salon.distance_km)}` : ""}
        </Text>

        {salon.min_price !== undefined ? (
          <Text
            variant="bodySmall"
            style={[styles.priceText, { color: theme.colors.onSurface }]}
          >
            {t("explore.fromPrice", { price: formatPrice(salon.min_price) })}
          </Text>
        ) : null}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 18,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  mediaBox: {
    position: "relative",
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 12,
  },
  cover: {
    width: "100%",
    height: 214,
  },
  topLeftOverlay: {
    position: "absolute",
    top: 12,
    left: 12,
  },
  favBtn: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  metaBlock: {
    gap: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  name: {
    flex: 1,
    fontFamily: fontFamilies.semiBold,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    fontFamily: fontFamilies.semiBold,
  },
  priceText: {
    fontFamily: fontFamilies.semiBold,
    marginTop: 2,
  },
});
