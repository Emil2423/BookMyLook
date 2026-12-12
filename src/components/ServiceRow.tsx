import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Text, useTheme } from "react-native-paper";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies } from "@/theme/tokens";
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
      activeOpacity={0.78}
      style={[
        styles.row,
        {
          borderBottomColor: theme.colors.outlineVariant,
        },
      ]}
      testID={`service-row-${service.id}`}
    >
      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text
            variant="titleSmall"
            style={[styles.name, { color: theme.colors.onSurface }]}
          >
            {service.name}
          </Text>
          {service.gender_applicability !== "ALL" ? (
            <GenderBadge value={service.gender_applicability} />
          ) : null}
        </View>
        {service.description ? (
          <Text
            variant="bodySmall"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            {service.description}
          </Text>
        ) : null}
        <Text
          variant="labelSmall"
          style={[styles.duration, { color: theme.colors.onSurfaceVariant }]}
        >
          {formatDuration(service.duration_minutes, locale)}
        </Text>
      </View>

      <View style={styles.rightCluster}>
        <Text
          variant="titleSmall"
          style={[styles.price, { color: theme.colors.onSurface }]}
        >
          {formatPrice(service.price)}
        </Text>
        <View
          style={[
            styles.toggleCircle,
            selected
              ? {
                  backgroundColor: theme.colors.primary,
                  borderColor: theme.colors.primary,
                }
              : {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.outline,
                },
          ]}
        >
          <MaterialCommunityIcons
            name={selected ? "check" : "plus"}
            size={16}
            color={selected ? theme.colors.onPrimary : theme.colors.onSurface}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  name: {
    fontFamily: fontFamilies.semiBold,
  },
  duration: {
    marginTop: 2,
  },
  rightCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  price: {
    fontFamily: fontFamilies.semiBold,
  },
  toggleCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
