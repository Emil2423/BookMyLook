import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

/** Trigger subtle selection haptic on native platforms; no-op on web. */
export async function triggerSelectionHaptic(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Haptics.selectionAsync();
  } catch {
    // Ignore unsupported hardware haptic failures
  }
}

/** Trigger light tactile impact for cards and pills on native platforms. */
export async function triggerLightImpact(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Ignore unsupported hardware haptic failures
  }
}

/** Trigger medium tactile impact for favorite toggles and primary confirmations. */
export async function triggerMediumImpact(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // Ignore unsupported hardware haptic failures
  }
}

/** Trigger success notification haptic after completing bookings or copying codes. */
export async function triggerSuccessHaptic(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Ignore unsupported hardware haptic failures
  }
}

/** Trigger warning notification haptic on conflicts or validation issues. */
export async function triggerWarningHaptic(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch {
    // Ignore unsupported hardware haptic failures
  }
}
