import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { Button, Text, useTheme } from "react-native-paper";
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
  const first = withCoords[0];

  const initialRegion = {
    latitude: first ? toNumber(first.latitude) : 40.3777,
    longitude: first ? toNumber(first.longitude) : 49.8519,
    latitudeDelta: 0.08,
    longitudeDelta: 0.08,
  };

  return (
    <View style={styles.container}>
      <View style={[styles.mapWrap, { borderColor: theme.colors.outlineVariant }]}>
        <MapView style={styles.map} initialRegion={initialRegion}>
          {withCoords.map((salon) => (
            <Marker
              key={salon.id}
              coordinate={{
                latitude: toNumber(salon.latitude),
                longitude: toNumber(salon.longitude),
              }}
              title={salon.name}
              description={salon.address}
              onCalloutPress={() => onSelectSalon(salon.id)}
            />
          ))}
        </MapView>
      </View>

      <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, marginVertical: 10 }}>
        {t("explore.mapFallbackHint")}
      </Text>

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
            <Text variant="titleSmall" style={[styles.pinName, { color: theme.colors.onSurface }]}>
              {salon.name}
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {salon.address}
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
  container: { flex: 1 },
  mapWrap: { height: 240, borderRadius: 16, overflow: "hidden", borderWidth: 1 },
  map: { flex: 1 },
  pinRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  pinInfo: { flex: 1, gap: 4 },
  pinName: { fontFamily: fontFamilies.semiBold },
});
