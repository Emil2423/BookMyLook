import React from "react";
import { StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { fontFamilies } from "@/theme/tokens";

interface AvatarBadgeProps {
  name: string;
  size?: number;
  tone?: "primary" | "secondary" | "neutral";
  testID?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AvatarBadge({
  name,
  size = 40,
  tone = "primary",
  testID,
}: AvatarBadgeProps) {
  const theme = useTheme();
  const isInverse = tone === "primary";
  const bg = isInverse
    ? theme.colors.primary
    : tone === "secondary"
      ? theme.colors.secondaryContainer
      : theme.colors.surfaceVariant;
  const fg = isInverse
    ? theme.colors.onPrimary
    : tone === "secondary"
      ? theme.colors.onSecondaryContainer
      : theme.colors.onSurface;

  return (
    <View
      testID={testID}
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
    >
      <Text
        variant={size >= 48 ? "titleMedium" : "labelLarge"}
        style={[styles.initials, { color: fg }]}
      >
        {getInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  initials: {
    fontFamily: fontFamilies.semiBold,
    letterSpacing: 0.4,
  },
});
