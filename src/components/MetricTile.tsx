import React, { type ComponentProps } from "react";
import { StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Surface, Text, useTheme } from "react-native-paper";
import { brandColors } from "@/theme/tokens";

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

  const accent =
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
          : theme.colors.primary;

  const badgeBg =
    tone === "secondary" ? theme.colors.secondaryContainer : theme.colors.surfaceVariant;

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
      elevation={1}
    >
      <View style={[styles.iconCircle, { backgroundColor: badgeBg }]}>
        <MaterialCommunityIcons name={icon} size={18} color={accent} />
      </View>
      <Text
        variant="labelSmall"
        numberOfLines={1}
        style={[styles.label, { color: theme.colors.onSurfaceVariant }]}
      >
        {label}
      </Text>
      <Text variant="titleLarge" style={styles.value} numberOfLines={1}>
        {value}
      </Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 100,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontWeight: "600",
  },
  value: {
    fontWeight: "800",
  },
});
