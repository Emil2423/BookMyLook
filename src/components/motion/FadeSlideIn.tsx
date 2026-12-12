import React, { useEffect, useState } from "react";
import { Animated, type StyleProp, type ViewStyle } from "react-native";
import { EASE_OUT_CUBIC, IS_TEST_ENV, USE_NATIVE_DRIVER } from "./motionConfig";

interface FadeSlideInProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  distance?: number;
  direction?: "up" | "left" | "right";
  style?: StyleProp<ViewStyle>;
}

/** Smooth staggered entrance transition with fade and directional slide. */
export function FadeSlideIn({
  children,
  delay = 0,
  duration = 320,
  distance = 14,
  direction = "up",
  style,
}: FadeSlideInProps) {
  const [progress] = useState(() => new Animated.Value(IS_TEST_ENV ? 1 : 0));

  useEffect(() => {
    if (IS_TEST_ENV) return;
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration,
      delay,
      easing: EASE_OUT_CUBIC,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    anim.start();
    return () => anim.stop();
  }, [delay, duration, progress]);

  const translateInterpolate =
    direction === "up"
      ? {
          translateY: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [distance, 0],
          }),
        }
      : {
          translateX: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [direction === "left" ? distance : -distance, 0],
          }),
        };

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [translateInterpolate],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
