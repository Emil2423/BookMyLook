import React from "react";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { Card, IconButton, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import type { Salon } from "@/types/models";
import { formatDistanceKm, formatPrice } from "@/utils/format";
import { GenderBadge } from "./GenderBadge";
import { StarRating } from "./StarRating";

interface SalonCardProps {
  salon: Salon;
  onPress: () => void;
  onToggleFavorite?: () => void;
}

export function SalonCard({ salon, onPress, onToggleFavorite }: SalonCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Card style={styles.card} mode="elevated" testID={`salon-card-${salon.id}`}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
        {salon.cover_photo_url ? (
          <Image source={{ uri: salon.cover_photo_url }} style={styles.cover} />
        ) : (
          <View style={[styles.cover, { backgroundColor: theme.colors.surfaceVariant }]} />
        )}
        <Card.Content style={styles.content}>
          <View style={styles.headerRow}>
            <View style={styles.titleBlock}>
              <Text variant="titleMedium" style={styles.name} numberOfLines={1}>
                {salon.name}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {salon.address}, {salon.city}
              </Text>
            </View>
            {onToggleFavorite ? (
              <IconButton
                icon={salon.is_favorite ? "heart" : "heart-outline"}
                iconColor={salon.is_favorite ? "#B03A6B" : theme.colors.onSurfaceVariant}
                onPress={onToggleFavorite}
                testID={`fav-toggle-${salon.id}`}
                accessibilityLabel={`Favorite ${salon.name}`}
              />
            ) : null}
          </View>

          <View style={styles.metaRow}>
            <GenderBadge value={salon.gender_type} />
            <StarRating rating={salon.avg_rating} />
            {salon.distance_km !== undefined ? (
              <Text variant="labelMedium" style={{ color: theme.colors.primary }}>
                {formatDistanceKm(salon.distance_km)}
              </Text>
            ) : null}
            {salon.min_price !== undefined ? (
              <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {t("explore.fromPrice", { price: formatPrice(salon.min_price) })}
              </Text>
            ) : null}
          </View>
        </Card.Content>
      </TouchableOpacity>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12, overflow: "hidden", borderRadius: 14 },
  cover: { width: "100%", height: 140 },
  content: { paddingTop: 12, gap: 8 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  titleBlock: { flex: 1, paddingRight: 8 },
  name: { fontWeight: "700" },
  metaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10 },
});
