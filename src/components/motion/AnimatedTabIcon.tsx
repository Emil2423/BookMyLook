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
  size: number;
}

/** Bottom navigation tab icon with spring bounce and soft active pill highlight. */
export function AnimatedTabIcon({
  focused,
  activeName,
  inactiveName,
  color,
  size,
}: AnimatedTabIconProps) {
  const theme = useTheme();
  const [scale] = useState(() => new Animated.Value(focused ? 1.06 : 1));

  useEffect(() => {
    if (IS_TEST_ENV) return;
    const anim = Animated.spring(scale, {
      toValue: focused ? 1.08 : 1,
      ...SPRING_BOUNCY,
    });
    anim.start();
    return () => anim.stop();
  }, [focused, scale]);

  return (
    <Animated.View
      style={[
        styles.pill,
        {
          backgroundColor: focused
            ? theme.dark
              ? "rgba(250, 248, 245, 0.12)"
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
    paddingHorizontal: 14,
    paddingVertical: 3,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
});
