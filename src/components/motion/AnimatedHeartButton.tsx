import React, { useState } from "react";
import { Animated, Pressable, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { triggerMediumImpact } from "@/utils/haptics";
import { GlassSurface } from "./GlassSurface";
import { IS_TEST_ENV, SPRING_BOUNCY, USE_NATIVE_DRIVER } from "./motionConfig";

interface AnimatedHeartButtonProps {
  isFavorite: boolean;
  onPress: () => void;
  testID?: string;
  accessibilityLabel?: string;
}

/** Frosted circular favorite button with spring bounce and halo pulse animation. */
export function AnimatedHeartButton({
  isFavorite,
  onPress,
  testID,
  accessibilityLabel,
}: AnimatedHeartButtonProps) {
  const theme = useTheme();
  const [scale] = useState(() => new Animated.Value(1));
  const [ringScale] = useState(() => new Animated.Value(0.8));
  const [ringOpacity] = useState(() => new Animated.Value(0));

  const handlePress = () => {
    void triggerMediumImpact();
    if (!IS_TEST_ENV) {
      scale.setValue(0.84);
      Animated.sequence([
        Animated.spring(scale, {
          toValue: 1.24,
          ...SPRING_BOUNCY,
        }),
        Animated.spring(scale, {
          toValue: 1,
          ...SPRING_BOUNCY,
        }),
      ]).start();

      if (!isFavorite) {
        ringScale.setValue(0.85);
        ringOpacity.setValue(0.55);
        Animated.parallel([
          Animated.timing(ringScale, {
            toValue: 1.7,
            duration: 360,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(ringOpacity, {
            toValue: 0,
            duration: 360,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]).start();
      }
    }
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      style={styles.hitArea}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pulseRing,
          {
            borderColor: theme.colors.secondary,
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      <GlassSurface intensity={45} style={styles.circle}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <MaterialCommunityIcons
            name={isFavorite ? "heart" : "heart-outline"}
            size={18}
            color={isFavorite ? theme.colors.secondary : theme.colors.onSurface}
          />
        </Animated.View>
      </GlassSurface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hitArea: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  pulseRing: {
    position: "absolute",
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
});
