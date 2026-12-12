import React from "react";
import { Platform, Text } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { VoucherCard } from "@/components/VoucherCard";
import {
  AnimatedHeartButton,
  AnimatedProgressBar,
  AnimatedTabIcon,
  AppTabBar,
  BookingCardSkeleton,
  FadeSlideIn,
  GlassSurface,
  ResponsiveContainer,
  SalonCardSkeleton,
  SalonProfileSkeleton,
  ScalePressable,
  ShimmerBox,
} from "@/components/motion";
import type { Appointment } from "@/types/models";
import {
  triggerLightImpact,
  triggerMediumImpact,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from "@/utils/haptics";
import { renderWithProviders } from "../test-utils";

const sampleAppointment: Appointment = {
  id: 77,
  customer_id: 1,
  salon_id: 1,
  salon_name: "Port Baku Beauty Atelier",
  salon_address: "153 Neftchilar Avenue",
  staff_id: 2,
  staff_name: "Leyla Mammadova",
  confirmation_code: "BML-7700",
  start_datetime: new Date(Date.now() + 86_400_000).toISOString(),
  end_datetime: new Date(Date.now() + 88_200_000).toISOString(),
  status: "CONFIRMED",
  any_staff_requested: false,
  total_duration_minutes: 45,
  estimated_total_price: 55,
  customer_note: null,
  cancellation_reason: null,
  cancelled_at: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  services: [
    {
      id: 10,
      appointment_id: 77,
      service_id: 4,
      service_name: "Editorial Blowout",
      price_at_booking: 55,
      duration_at_booking: 45,
    },
  ],
  payment: {
    id: 5,
    appointment_id: 77,
    amount: 55,
    method: null,
    status: "UNPAID",
    paid_at: null,
  },
};

describe("Motion, Glass & Haptic Primitives", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("handles ScalePressable press events and optional haptic triggers", async () => {
    const onPress = jest.fn();
    const { getByTestId, getByText } = await renderWithProviders(
      <ScalePressable onPress={onPress} haptic="selection" testID="scale-btn">
        <Text>Tap Me</Text>
      </ScalePressable>,
    );

    expect(getByText("Tap Me")).toBeTruthy();
    await fireEvent.press(getByTestId("scale-btn"));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  });

  it("renders FadeSlideIn directions, Shimmer skeletons, AnimatedProgressBar, GlassSurface, ResponsiveContainer, and AnimatedTabIcon", async () => {
    const { getByText, getByTestId } = await renderWithProviders(
      <ResponsiveContainer maxWidth={680} fill>
        <FadeSlideIn direction="up">
          <Text>Slide Up</Text>
        </FadeSlideIn>
        <FadeSlideIn direction="left">
          <Text>Slide Left</Text>
        </FadeSlideIn>
        <FadeSlideIn direction="right">
          <Text>Slide Right</Text>
        </FadeSlideIn>
        <GlassSurface testID="glass-pill">
          <Text>Frosted Content</Text>
        </GlassSurface>
        <AnimatedProgressBar progress={0.75} />
        <AnimatedTabIcon
          focused
          activeName="compass"
          inactiveName="compass-outline"
          color="#111113"
          size={24}
        />
        <AnimatedTabIcon
          focused={false}
          activeName="heart"
          inactiveName="heart-outline"
          color="#68645E"
          size={24}
        />
        <ShimmerBox height={24} />
        <SalonCardSkeleton />
        <SalonProfileSkeleton />
        <BookingCardSkeleton />
      </ResponsiveContainer>,
    );

    expect(getByText("Slide Up")).toBeTruthy();
    expect(getByText("Slide Left")).toBeTruthy();
    expect(getByText("Slide Right")).toBeTruthy();
    expect(getByTestId("glass-pill")).toBeTruthy();
    expect(getByText("Frosted Content")).toBeTruthy();
  });

  it("toggles AnimatedHeartButton and invokes haptic feedback", async () => {
    const onToggle = jest.fn();
    const { getByTestId } = await renderWithProviders(
      <AnimatedHeartButton
        isFavorite={false}
        onPress={onToggle}
        testID="heart-toggle-test"
        accessibilityLabel="Favorite studio"
      />,
    );

    await fireEvent.press(getByTestId("heart-toggle-test"));
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Medium);
  });

  it("copies confirmation code from VoucherCard and shows copied state", async () => {
    const { getByTestId, findByText } = await renderWithProviders(
      <VoucherCard appointment={sampleAppointment} />,
    );

    await fireEvent.press(getByTestId("copy-voucher-code-btn"));
    await waitFor(() => {
      expect(Clipboard.setStringAsync).toHaveBeenCalledWith("BML-7700");
    });
    expect(await findByText("Copied")).toBeTruthy();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  it("filters hidden routes and navigates on AppTabBar tab press with haptics", async () => {
    const emit = jest.fn(() => ({ defaultPrevented: false }));
    const navigateToTab = jest.fn();

    const { getByTestId, queryByTestId, getByText } = await renderWithProviders(
      <AppTabBar
        state={{
          index: 0,
          routes: [
            { key: "explore-key", name: "explore" },
            { key: "bookings-key", name: "bookings" },
            { key: "salon-hidden-key", name: "salon/[id]" },
            { key: "profile-hidden-key", name: "profile" },
          ],
        }}
        descriptors={{
          "explore-key": {
            options: {
              title: "Explore",
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="compass"
                  inactiveName="compass-outline"
                  color={color}
                  size={size}
                />
              ),
            },
          },
          "bookings-key": {
            options: {
              title: "Bookings",
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="calendar-check"
                  inactiveName="calendar-check-outline"
                  color={color}
                  size={size}
                />
              ),
            },
          },
          "salon-hidden-key": {
            options: {
              href: null,
              title: "Hidden Salon",
              tabBarIcon: () => <Text>HiddenHref</Text>,
            },
          },
          "profile-hidden-key": {
            options: {
              title: "Hidden Display None",
              tabBarItemStyle: { display: "none" },
              tabBarIcon: () => <Text>HiddenDisplay</Text>,
            },
          },
        }}
        emitter={{ emit }}
        navigateToTab={navigateToTab}
      />,
    );

    expect(getByText("Explore")).toBeTruthy();
    expect(getByText("Bookings")).toBeTruthy();
    expect(queryByTestId("tab-salon/[id]")).toBeNull();
    expect(queryByTestId("tab-profile")).toBeNull();

    await fireEvent.press(getByTestId("tab-bookings"));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith({
      type: "tabPress",
      target: "bookings-key",
      canPreventDefault: true,
    });
    expect(navigateToTab).toHaveBeenCalledWith("bookings-key");
  });

  it("fires native haptics cleanly and safely no-ops on web", async () => {
    await triggerSelectionHaptic();
    await triggerLightImpact();
    await triggerMediumImpact();
    await triggerSuccessHaptic();
    await triggerWarningHaptic();

    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Medium);
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Warning,
    );

    jest.clearAllMocks();
    const originalOs = Platform.OS;
    try {
      Object.defineProperty(Platform, "OS", { configurable: true, value: "web" });
      await triggerSelectionHaptic();
      await triggerLightImpact();
      await triggerMediumImpact();
      await triggerSuccessHaptic();
      await triggerWarningHaptic();
      expect(Haptics.selectionAsync).not.toHaveBeenCalled();
      expect(Haptics.impactAsync).not.toHaveBeenCalled();
      expect(Haptics.notificationAsync).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(Platform, "OS", { configurable: true, value: originalOs });
    }
  });
});
