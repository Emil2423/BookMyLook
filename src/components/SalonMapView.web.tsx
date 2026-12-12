import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, Surface, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { fontFamilies } from "@/theme/tokens";
import type { Salon } from "@/types/models";
import { toNumber } from "@/utils/booking";
import { openExternalMaps } from "@/utils/maps";
import { GenderBadge } from "./GenderBadge";

interface SalonMapViewProps {
  salons: Salon[];
  onSelectSalon: (salonId: number) => void;
}

export function SalonMapView({ salons, onSelectSalon }: SalonMapViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const withCoords = salons.filter((s) => s.latitude !== null && s.longitude !== null);

  return (
    <View style={styles.container} testID="mock-map-view">
      <Surface
        style={[
          styles.webMapPlaceholder,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
        ]}
        elevation={0}
      >
        <View style={[styles.pinBadge, { backgroundColor: theme.colors.secondaryContainer }]}>
          <MaterialCommunityIcons
            name="map-marker-radius-outline"
            size={24}
            color={theme.colors.secondary}
          />
        </View>
        <Text variant="titleSmall" style={[styles.bold, { color: theme.colors.onSurface }]}>
          Baku Interactive Locations ({withCoords.length})
        </Text>
        <Text
          variant="bodySmall"
          style={[styles.hint, { color: theme.colors.onSurfaceVariant }]}
        >
          {t("explore.mapFallbackHint")}
        </Text>
      </Surface>

      {withCoords.map((salon) => (
        <TouchableOpacity
          key={salon.id}
          onPress={() => onSelectSalon(salon.id)}
          activeOpacity={0.8}
          style={[
            styles.pinRow,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.outlineVariant,
            },
          ]}
        >
          <View style={styles.pinInfo}>
            <Text variant="titleSmall" style={[styles.bold, { color: theme.colors.onSurface }]}>
              {salon.name}
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {salon.address} ({toNumber(salon.latitude).toFixed(4)},{" "}
              {toNumber(salon.longitude).toFixed(4)})
            </Text>
            <GenderBadge value={salon.gender_type} />
          </View>
          <Button
            compact
            mode="outlined"
            onPress={() =>
              void openExternalMaps(toNumber(salon.latitude), toNumber(salon.longitude), salon.name)
            }
          >
            {t("common.openInMaps")}
          </Button>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 10 },
  webMapPlaceholder: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 6,
  },
  pinBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  hint: { textAlign: "center" },
  pinRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  pinInfo: { flex: 1, gap: 4 },
  bold: { fontFamily: fontFamilies.semiBold },
});
