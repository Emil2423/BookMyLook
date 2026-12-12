import React from "react";
import { StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";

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
  const bg =
    tone === "secondary"
      ? theme.colors.secondaryContainer
      : tone === "neutral"
        ? theme.colors.surfaceVariant
        : theme.colors.primaryContainer;
  const fg =
    tone === "secondary"
      ? theme.colors.onSecondaryContainer
      : tone === "neutral"
        ? theme.colors.onSurfaceVariant
        : theme.colors.onPrimaryContainer;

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
  },
  initials: {
    fontWeight: "700",
    letterSpacing: 0.4,
  },
});
