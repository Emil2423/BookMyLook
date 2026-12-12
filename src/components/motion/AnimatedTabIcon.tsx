import React, { useEffect, useState, type ComponentProps } from "react";
import { Animated, StyleSheet } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { IS_TEST_ENV, SPRING_BOUNCY } from "./motionConfig";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

interface AnimatedTabIconProps {
  focused: boolean;
  activeName: IconName;
  inactiveName: IconName;
  color: string;
  size?: number;
}

/** Fixed-dimension bottom tab icon with spring pop and soft active pill highlight. */
export function AnimatedTabIcon({
  focused,
  activeName,
  inactiveName,
  color,
  size = 22,
}: AnimatedTabIconProps) {
  const theme = useTheme();
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (IS_TEST_ENV) return;
    if (focused) {
      scale.setValue(0.9);
      const anim = Animated.sequence([
        Animated.spring(scale, {
          toValue: 1.08,
          ...SPRING_BOUNCY,
        }),
        Animated.spring(scale, {
          toValue: 1,
          ...SPRING_BOUNCY,
        }),
      ]);
      anim.start();
      return () => anim.stop();
    }
    const reset = Animated.spring(scale, {
      toValue: 1,
      ...SPRING_BOUNCY,
    });
    reset.start();
    return () => reset.stop();
  }, [focused, scale]);

  return (
    <Animated.View
      style={[
        styles.pill,
        {
          backgroundColor: focused
            ? theme.dark
              ? "rgba(250, 248, 245, 0.14)"
              : "rgba(17, 17, 19, 0.08)"
            : "transparent",
          transform: [{ scale }],
        },
      ]}
    >
      <MaterialCommunityIcons
        name={focused ? activeName : inactiveName}
        color={color}
        size={size}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 52,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
});
