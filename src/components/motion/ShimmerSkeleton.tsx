import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "react-native-paper";
import { shadows } from "@/theme/tokens";
import { IS_TEST_ENV, USE_NATIVE_DRIVER } from "./motionConfig";

interface ShimmerBoxProps {
  width?: DimensionValue;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/** Shimmering gradient placeholder block used while screens fetch data. */
export function ShimmerBox({
  width = "100%",
  height,
  borderRadius = 12,
  style,
}: ShimmerBoxProps) {
  const theme = useTheme();
  const [translateX] = useState(() => new Animated.Value(-220));

  useEffect(() => {
    if (IS_TEST_ENV) return;
    translateX.setValue(-220);
    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: 360,
        duration: 1250,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [translateX]);

  const baseBg = theme.dark ? "#1B1B20" : "#ECE8E1";
  const highlight = theme.dark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.72)";

  return (
    <View
      style={[
        styles.box,
        {
          width,
          height,
          borderRadius,
          backgroundColor: baseBg,
        },
        style,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shimmerTrack,
          {
            transform: [{ translateX }],
          },
        ]}
      >
        <LinearGradient
          colors={["transparent", highlight, "transparent"]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.shimmerGradient}
        />
      </Animated.View>
    </View>
  );
}

/** Luxury skeleton placeholder matching SalonCard aspect ratio and footer metadata. */
export function SalonCardSkeleton() {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.cardSkeleton,
        shadows.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
    >
      <ShimmerBox height={200} borderRadius={16} />
      <View style={styles.cardMetaSkeleton}>
        <View style={styles.rowBetween}>
          <ShimmerBox width="62%" height={18} borderRadius={8} />
          <ShimmerBox width={46} height={18} borderRadius={999} />
        </View>
        <ShimmerBox width="48%" height={14} borderRadius={6} />
        <ShimmerBox width="30%" height={14} borderRadius={6} />
      </View>
    </View>
  );
}

/** Shimmer skeleton matching SalonProfileScreen hero, sheet header, and service rows. */
export function SalonProfileSkeleton() {
  const theme = useTheme();

  return (
    <View style={[styles.profileSkeleton, { backgroundColor: theme.colors.background }]}>
      <ShimmerBox height={256} borderRadius={0} />
      <View
        style={[
          styles.profileSheetSkeleton,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
        ]}
      >
        <ShimmerBox width="66%" height={24} borderRadius={8} />
        <ShimmerBox width="42%" height={14} borderRadius={6} />
        <ShimmerBox width="85%" height={14} borderRadius={6} />
        <View style={styles.rowGap}>
          <ShimmerBox width={88} height={34} borderRadius={999} />
          <ShimmerBox width={96} height={34} borderRadius={999} />
          <ShimmerBox width={84} height={34} borderRadius={999} />
        </View>
      </View>
      <View style={styles.paddedGap}>
        <ShimmerBox height={68} borderRadius={16} />
        <ShimmerBox height={68} borderRadius={16} />
        <ShimmerBox height={68} borderRadius={16} />
      </View>
    </View>
  );
}

/** Shimmer skeleton matching booking cards and digital vouchers. */
export function BookingCardSkeleton() {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.bookingSkeleton,
        shadows.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
    >
      <View style={styles.rowBetween}>
        <ShimmerBox width="55%" height={18} borderRadius={8} />
        <ShimmerBox width={86} height={24} borderRadius={999} />
      </View>
      <ShimmerBox width="68%" height={14} borderRadius={6} />
      <ShimmerBox width="42%" height={14} borderRadius={6} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: "hidden",
    position: "relative",
  },
  shimmerTrack: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 180,
  },
  shimmerGradient: {
    flex: 1,
    width: 180,
  },
  cardSkeleton: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    marginBottom: 16,
    gap: 12,
  },
  cardMetaSkeleton: {
    gap: 8,
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  profileSkeleton: {
    flex: 1,
  },
  profileSheetSkeleton: {
    marginTop: -20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  rowGap: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  paddedGap: {
    padding: 16,
    gap: 12,
  },
  bookingSkeleton: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    gap: 10,
  },
});
