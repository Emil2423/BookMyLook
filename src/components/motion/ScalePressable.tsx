import React, { useState } from "react";
import {
  Animated,
  Pressable,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  triggerLightImpact,
  triggerMediumImpact,
  triggerSelectionHaptic,
} from "@/utils/haptics";
import { IS_TEST_ENV, SPRING_SNAPPY } from "./motionConfig";

export type HapticType = "selection" | "light" | "medium" | "none";

interface ScalePressableProps {
  children: React.ReactNode;
  onPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  scaleTo?: number;
  haptic?: HapticType;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
}

function fireHaptic(type: HapticType): void {
  if (type === "selection") {
    void triggerSelectionHaptic();
  } else if (type === "light") {
    void triggerLightImpact();
  } else if (type === "medium") {
    void triggerMediumImpact();
  }
}

/** Pressable container with spring scale feedback and optional native haptics. */
export function ScalePressable({
  children,
  onPress,
  disabled = false,
  scaleTo = 0.97,
  haptic = "none",
  style,
  contentStyle,
  testID,
  accessibilityLabel,
}: ScalePressableProps) {
  const [scale] = useState(() => new Animated.Value(1));

  const animateTo = (target: number) => {
    if (IS_TEST_ENV) return;
    Animated.spring(scale, {
      toValue: target,
      ...SPRING_SNAPPY,
    }).start();
  };

  const handlePress = (event: GestureResponderEvent) => {
    if (disabled) return;
    if (haptic !== "none") {
      fireHaptic(haptic);
    }
    onPress?.(event);
  };

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={() => {
        if (!disabled) animateTo(scaleTo);
      }}
      onPressOut={() => animateTo(1)}
      disabled={disabled}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      style={style}
    >
      <Animated.View style={[contentStyle, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
