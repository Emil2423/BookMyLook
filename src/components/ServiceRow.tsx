import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Checkbox, Surface, Text, useTheme } from "react-native-paper";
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
    <TouchableOpacity onPress={onToggle} activeOpacity={0.8} testID={`service-row-${service.id}`}>
      <Surface
        style={[
          styles.row,
          {
            borderColor: selected ? theme.colors.primary : theme.colors.outlineVariant,
            backgroundColor: selected ? theme.colors.primaryContainer : theme.colors.surface,
          },
        ]}
        elevation={0}
      >
        <Checkbox status={selected ? "checked" : "unchecked"} onPress={onToggle} />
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
          <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {formatDuration(service.duration_minutes, locale)}
          </Text>
        </View>
        <Text variant="titleSmall" style={[styles.price, { color: theme.colors.primary }]}>
          {formatPrice(service.price)}
        </Text>
      </Surface>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    gap: 8,
  },
  info: { flex: 1, gap: 4 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  name: { fontWeight: "600" },
  price: { fontWeight: "700" },
});
