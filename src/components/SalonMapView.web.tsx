import React from "react";
import { StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, Card, Surface, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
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
          { backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outlineVariant },
        ]}
        elevation={0}
      >
        <MaterialCommunityIcons name="map-search-outline" size={32} color={theme.colors.primary} />
        <Text variant="titleSmall" style={styles.bold}>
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
        <Card key={salon.id} style={styles.pinCard} onPress={() => onSelectSalon(salon.id)}>
          <Card.Content style={styles.pinRow}>
            <View style={styles.pinInfo}>
              <Text variant="titleSmall" style={styles.bold}>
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
          </Card.Content>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 10 },
  webMapPlaceholder: {
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    gap: 6,
  },
  hint: { textAlign: "center" },
  pinCard: { borderRadius: 14 },
  pinRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  pinInfo: { flex: 1, gap: 4 },
  bold: { fontWeight: "700" },
});
