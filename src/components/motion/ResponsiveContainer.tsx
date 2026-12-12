import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

interface ResponsiveContainerProps {
  children: React.ReactNode;
  maxWidth?: number;
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Centers app content on tablets and wide browser viewports while staying full-width on phones. */
export function ResponsiveContainer({
  children,
  maxWidth = 760,
  fill = false,
  style,
}: ResponsiveContainerProps) {
  return (
    <View
      style={[
        styles.container,
        fill ? styles.fill : undefined,
        { maxWidth },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignSelf: "center",
  },
  fill: {
    flex: 1,
  },
});
