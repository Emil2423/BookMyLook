import React, { type ComponentProps } from "react";
import { StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Surface, Text, useTheme } from "react-native-paper";
import { brandColors, fontFamilies } from "@/theme/tokens";

interface MetricTileProps {
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
  label: string;
  value: string | number;
  tone?: "primary" | "secondary" | "success" | "warning";
  testID?: string;
}

export function MetricTile({
  icon,
  label,
  value,
  tone = "primary",
  testID,
}: MetricTileProps) {
  const theme = useTheme();

  const iconColor =
    tone === "success"
      ? theme.dark
        ? brandColors.successDark
        : brandColors.success
      : tone === "warning"
        ? theme.dark
          ? brandColors.warningDark
          : brandColors.warning
        : tone === "secondary"
          ? theme.colors.secondary
          : theme.colors.onSurfaceVariant;

  return (
    <Surface
      testID={testID}
      style={[
        styles.tile,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
      elevation={0}
    >
      <View style={styles.topRow}>
        <Text
          variant="labelSmall"
          numberOfLines={1}
          style={[styles.label, { color: theme.colors.onSurfaceVariant }]}
        >
          {label.toUpperCase()}
        </Text>
        <MaterialCommunityIcons name={icon} size={16} color={iconColor} />
      </View>
      <Text
        variant="headlineSmall"
        style={[styles.value, { color: theme.colors.onSurface }]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 100,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  label: {
    flex: 1,
    fontFamily: fontFamilies.semiBold,
    letterSpacing: 0.4,
  },
  value: {
    fontFamily: fontFamilies.bold,
  },
});
