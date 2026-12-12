import React, { type ComponentProps } from "react";
import { StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Surface, Text, useTheme } from "react-native-paper";
import { FadeSlideIn } from "@/components/motion";
import { brandColors, fontFamilies, shadows } from "@/theme/tokens";

interface MetricTileProps {
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
  label: string;
  value: string | number;
  tone?: "primary" | "secondary" | "success" | "warning";
  index?: number;
  testID?: string;
}

export function MetricTile({
  icon,
  label,
  value,
  tone = "primary",
  index = 0,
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
          : theme.colors.onSurface;

  const iconBg =
    tone === "success"
      ? theme.dark
        ? "rgba(110, 231, 183, 0.14)"
        : "#ECFDF5"
      : tone === "warning"
        ? theme.dark
          ? "rgba(252, 211, 77, 0.14)"
          : "#FFFBEB"
        : tone === "secondary"
          ? theme.colors.secondaryContainer
          : theme.colors.surfaceVariant;

  return (
    <FadeSlideIn delay={Math.min(index * 55, 200)} distance={10} style={styles.flexWrap}>
      <Surface
        testID={testID}
        style={[
          styles.tile,
          shadows.card,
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
          <View style={[styles.iconBadge, { backgroundColor: iconBg }]}>
            <MaterialCommunityIcons name={icon} size={16} color={iconColor} />
          </View>
        </View>
        <Text
          variant="headlineSmall"
          style={[styles.value, { color: theme.colors.onSurface }]}
          numberOfLines={1}
        >
          {value}
        </Text>
      </Surface>
    </FadeSlideIn>
  );
}

const styles = StyleSheet.create({
  flexWrap: {
    flex: 1,
    minWidth: 100,
  },
  tile: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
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
  iconBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  value: {
    fontFamily: fontFamilies.bold,
  },
});
