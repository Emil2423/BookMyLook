import React from "react";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Card, IconButton, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import type { Salon } from "@/types/models";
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

  return (
    <Card
      style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
      mode="elevated"
      testID={`salon-card-${salon.id}`}
    >
      <View style={styles.mediaClip}>
        <TouchableOpacity onPress={onPress} activeOpacity={0.88}>
          <View style={styles.mediaBox}>
            {salon.cover_photo_url ? (
              <Image source={{ uri: salon.cover_photo_url }} style={styles.cover} />
            ) : (
              <View style={[styles.cover, { backgroundColor: theme.colors.surfaceVariant }]} />
            )}

            <View style={styles.topOverlay}>
              <GenderBadge value={salon.gender_type} />
              {onToggleFavorite ? (
                <IconButton
                  icon={salon.is_favorite ? "heart" : "heart-outline"}
                  iconColor={salon.is_favorite ? "#B03A6B" : "#1D1822"}
                  containerColor="rgba(255, 255, 255, 0.92)"
                  size={20}
                  onPress={onToggleFavorite}
                  testID={`fav-toggle-${salon.id}`}
                  accessibilityLabel={`Favorite ${salon.name}`}
                  style={styles.favBtn}
                />
              ) : null}
            </View>

            {ratingVal > 0 ? (
              <View style={styles.ratingPill}>
                <MaterialCommunityIcons name="star" size={14} color="#EAC07B" />
                <Text variant="labelMedium" style={styles.ratingText}>
                  {ratingVal.toFixed(1)}
                </Text>
              </View>
            ) : null}
          </View>

          <Card.Content style={styles.content}>
            <View style={styles.titleRow}>
              <Text variant="titleMedium" style={styles.name} numberOfLines={1}>
                {salon.name}
              </Text>
              {salon.min_price !== undefined ? (
                <View style={[styles.pricePill, { backgroundColor: theme.colors.primaryContainer }]}>
                  <Text
                    variant="labelMedium"
                    style={[styles.priceText, { color: theme.colors.onPrimaryContainer }]}
                  >
                    {t("explore.fromPrice", { price: formatPrice(salon.min_price) })}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.metaRow}>
              <MaterialCommunityIcons
                name="map-marker-outline"
                size={15}
                color={theme.colors.onSurfaceVariant}
              />
              <Text
                variant="bodySmall"
                numberOfLines={1}
                style={[styles.address, { color: theme.colors.onSurfaceVariant }]}
              >
                {salon.address}, {salon.city}
              </Text>
              {salon.distance_km !== undefined ? (
                <Text variant="labelMedium" style={{ color: theme.colors.primary, fontWeight: "700" }}>
                  · {formatDistanceKm(salon.distance_km)}
                </Text>
              ) : null}
            </View>
          </Card.Content>
        </TouchableOpacity>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 14, borderRadius: 18, borderWidth: 1 },
  mediaClip: { borderRadius: 18, overflow: "hidden" },
  mediaBox: { position: "relative" },
  cover: { width: "100%", height: 180 },
  topOverlay: {
    position: "absolute",
    top: 10,
    left: 12,
    right: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  favBtn: { margin: 0 },
  ratingPill: {
    position: "absolute",
    bottom: 10,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(20, 16, 22, 0.82)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ratingText: { color: "#FFFFFF", fontWeight: "700" },
  content: { paddingVertical: 14, gap: 6 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  name: { flex: 1, fontWeight: "800" },
  pricePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  priceText: { fontWeight: "700" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  address: { flexShrink: 1 },
});
