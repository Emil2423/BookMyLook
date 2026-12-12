import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Surface, Text, useTheme } from "react-native-paper";
import { usePreferencesStore } from "@/store/preferencesStore";
import type { Service } from "@/types/models";
import { formatDuration, formatPrice } from "@/utils/format";
import { GenderBadge } from "./GenderBadge";

interface ServiceRowProps {
  service: Service;
  selected: boolean;
  onToggle: () => void;
}

export function ServiceRow({ service, selected, onToggle }: ServiceRowProps) {
  const theme = useTheme();
  const locale = usePreferencesStore((s) => s.locale);

  return (
    <TouchableOpacity
      onPress={onToggle}
      activeOpacity={0.82}
      style={styles.touchWrap}
      testID={`service-row-${service.id}`}
    >
      <Surface
        style={[
          styles.row,
          {
            borderColor: selected ? theme.colors.primary : theme.colors.outlineVariant,
            backgroundColor: selected ? theme.colors.primaryContainer : theme.colors.surface,
            borderLeftWidth: selected ? 4 : 1,
          },
        ]}
        elevation={0}
      >
        <MaterialCommunityIcons
          name={selected ? "check-circle" : "plus-circle-outline"}
          size={24}
          color={selected ? theme.colors.primary : theme.colors.onSurfaceVariant}
        />
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Text variant="titleSmall" style={styles.name}>
              {service.name}
            </Text>
            <GenderBadge value={service.gender_applicability} />
          </View>
          {service.description ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {service.description}
            </Text>
          ) : null}
          <View style={styles.durationRow}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={14}
              color={theme.colors.onSurfaceVariant}
            />
            <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {formatDuration(service.duration_minutes, locale)}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.priceTag,
            { backgroundColor: selected ? theme.colors.surface : theme.colors.surfaceVariant },
          ]}
        >
          <Text variant="titleSmall" style={[styles.price, { color: theme.colors.primary }]}>
            {formatPrice(service.price)}
          </Text>
        </View>
      </Surface>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  touchWrap: { marginBottom: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  info: { flex: 1, gap: 4 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  name: { fontWeight: "700" },
  durationRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  priceTag: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  price: { fontWeight: "800" },
});
