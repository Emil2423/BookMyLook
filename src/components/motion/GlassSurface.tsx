import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { useTheme } from "react-native-paper";

interface GlassSurfaceProps {
  children: React.ReactNode;
  intensity?: number;
  tintOpacity?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Adaptive frosted-glass container using expo-blur with a hairline specular border. */
export function GlassSurface({
  children,
  intensity = 48,
  tintOpacity = 0.86,
  style,
  testID,
}: GlassSurfaceProps) {
  const theme = useTheme();
  const backdropColor = theme.dark
    ? `rgba(21, 21, 24, ${tintOpacity})`
    : `rgba(255, 255, 255, ${tintOpacity})`;

  return (
    <BlurView
      intensity={intensity}
      tint={theme.dark ? "dark" : "light"}
      testID={testID}
      style={[
        styles.base,
        {
          borderColor: theme.dark
            ? "rgba(255, 255, 255, 0.14)"
            : "rgba(230, 226, 218, 0.9)",
        },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={[styles.backdropTint, { backgroundColor: backdropColor }]}
      />
      {children}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: "hidden",
    borderWidth: 1,
    position: "relative",
  },
  backdropTint: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});
