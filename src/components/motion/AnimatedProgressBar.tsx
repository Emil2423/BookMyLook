import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "react-native-paper";
import { IS_TEST_ENV } from "./motionConfig";

interface AnimatedProgressBarProps {
  /** Normalized completion value between 0 and 1. */
  progress: number;
  height?: number;
}

/** Smooth gradient progress bar with animated width interpolation. */
export function AnimatedProgressBar({
  progress,
  height = 5,
}: AnimatedProgressBarProps) {
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(1, progress));
  const [widthAnim] = useState(() => new Animated.Value(clamped));

  useEffect(() => {
    if (IS_TEST_ENV) {
      widthAnim.setValue(clamped);
      return;
    }
    const anim = Animated.timing(widthAnim, {
      toValue: clamped,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [clamped, widthAnim]);

  const fillWidth = widthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View
      style={[
        styles.track,
        {
          height,
          borderRadius: height / 2,
          backgroundColor: theme.colors.outlineVariant,
        },
      ]}
    >
      <Animated.View style={[styles.fillWrap, { width: fillWidth, borderRadius: height / 2 }]}>
        <LinearGradient
          colors={[theme.colors.primary, theme.colors.secondary]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.fillGradient}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: "100%",
    overflow: "hidden",
  },
  fillWrap: {
    height: "100%",
    overflow: "hidden",
  },
  fillGradient: {
    flex: 1,
  },
});
