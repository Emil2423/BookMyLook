import { Easing, Platform } from "react-native";

export const USE_NATIVE_DRIVER = Platform.OS !== "web";
export const IS_TEST_ENV = Boolean(process.env.JEST_WORKER_ID);

export const SPRING_SNAPPY = {
  tension: 260,
  friction: 22,
  useNativeDriver: USE_NATIVE_DRIVER,
} as const;

export const SPRING_GENTLE = {
  tension: 160,
  friction: 20,
  useNativeDriver: USE_NATIVE_DRIVER,
} as const;

export const SPRING_BOUNCY = {
  tension: 320,
  friction: 14,
  useNativeDriver: USE_NATIVE_DRIVER,
} as const;

export const EASE_OUT_CUBIC = Easing.out(Easing.cubic);
