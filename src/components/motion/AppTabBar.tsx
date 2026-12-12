import React from "react";
import { Pressable, StyleSheet, View, type ColorValue, type StyleProp, type ViewStyle } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fontFamilies, shadows } from "@/theme/tokens";
import { triggerSelectionHaptic } from "@/utils/haptics";

export interface AppTabRoute {
  key: string;
  name: string;
  params?: object;
}

export interface AppTabDescriptorOptions {
  title?: string;
  href?: string | null;
  tabBarLabel?: unknown;
  tabBarItemStyle?: StyleProp<ViewStyle>;
  tabBarActiveTintColor?: ColorValue;
  tabBarInactiveTintColor?: ColorValue;
  tabBarIcon?: (props: { focused: boolean; color: string; size: number }) => React.ReactNode;
}

export interface AppTabBarProps {
  state: {
    index: number;
    routes: AppTabRoute[];
  };
  descriptors: Record<string, { options: AppTabDescriptorOptions }>;
  emitter: {
    emit: (opts: {
      type: "tabPress";
      target?: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigateToTab: (routeKey: string) => void;
  insets?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
}

/** Custom bottom navigation bar matching Expo Router 58 BottomTabView contract. */
export function AppTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: AppTabBarProps) {
  const theme = useTheme();
  const safeAreaInsets = useSafeAreaInsets();
  const bottomInset = insets?.bottom ?? safeAreaInsets.bottom;
  const activeRoute = state.routes[state.index];

  const visibleRoutes = state.routes.filter((route) => {
    const options = descriptors[route.key]?.options;
    if (!options || !options.tabBarIcon) return false;
    if (options.href === null) return false;
    const itemStyle = StyleSheet.flatten(options.tabBarItemStyle);
    if (itemStyle?.display === "none") return false;
    return true;
  });

  return (
    <View
      style={[
        styles.barOuter,
        shadows.sheet,
        {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outlineVariant,
          paddingBottom: Math.max(bottomInset, 8),
        },
      ]}
    >
      <View style={styles.barInner} accessibilityRole="tablist">
        {visibleRoutes.map((route) => {
          const descriptor = descriptors[route.key];
          const options = descriptor.options;
          const isFocused = activeRoute?.key === route.key;
          const activeColor =
            typeof options.tabBarActiveTintColor === "string"
              ? options.tabBarActiveTintColor
              : theme.colors.primary;
          const inactiveColor =
            typeof options.tabBarInactiveTintColor === "string"
              ? options.tabBarInactiveTintColor
              : theme.colors.onSurfaceVariant;
          const color = isFocused ? activeColor : inactiveColor;

          const label =
            typeof options.tabBarLabel === "string"
              ? options.tabBarLabel
              : options.title ?? route.name;

          const handlePress = () => {
            void triggerSelectionHaptic();
            const event = emitter.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={handlePress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              testID={`tab-${route.name}`}
              style={styles.tabBtn}
            >
              {options.tabBarIcon ? options.tabBarIcon({ focused: isFocused, color, size: 22 }) : null}
              <Text
                numberOfLines={1}
                style={[styles.label, { color }]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    borderTopWidth: 1,
    paddingTop: 8,
  },
  barInner: {
    flexDirection: "row",
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    minHeight: 50,
  },
  label: {
    fontSize: 11,
    fontFamily: fontFamilies.semiBold,
    lineHeight: 14,
    textAlign: "center",
  },
});
