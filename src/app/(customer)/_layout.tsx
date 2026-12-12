import React from "react";
import { Tabs } from "expo-router";
import { useTheme } from "react-native-paper";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { HeaderBackButton } from "@/components/HeaderBackButton";
import { RoleGuard } from "@/components/RoleGuard";
import { AnimatedTabIcon } from "@/components/motion";
import { shadows } from "@/theme/tokens";
import { triggerSelectionHaptic } from "@/utils/haptics";

export default function CustomerLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const detailHeaderOptions = (title = "") => ({
    href: null as null,
    headerShown: true,
    title,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: theme.colors.background },
    headerTintColor: theme.colors.onSurface,
    headerLeft: () => <HeaderBackButton fallbackHref="/(customer)/explore" />,
  });

  return (
    <RoleGuard allowedRoles={["CUSTOMER"]}>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: theme.colors.background }}
        edges={["top"]}
      >
        <Tabs
          screenListeners={{
            tabPress: () => {
              void triggerSelectionHaptic();
            },
          }}
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: theme.colors.primary,
            tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
            tabBarLabelStyle: {
              fontSize: 11,
              fontFamily: "PlusJakartaSans_600SemiBold",
              lineHeight: 14,
            },
            tabBarStyle: [
              shadows.sheet,
              {
                backgroundColor: theme.colors.surface,
                borderTopColor: theme.colors.outlineVariant,
                borderTopWidth: 1,
                height: 66 + insets.bottom,
                paddingTop: 6,
                paddingBottom: Math.max(insets.bottom, 6),
              },
            ],
          }}
        >
          <Tabs.Screen
            name="explore"
            options={{
              title: t("tabs.customer.explore"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="compass"
                  inactiveName="compass-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="bookings"
            options={{
              title: t("tabs.customer.bookings"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="calendar-check"
                  inactiveName="calendar-check-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="favorites"
            options={{
              title: t("tabs.customer.favorites"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="heart"
                  inactiveName="heart-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: t("tabs.customer.profile"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="account"
                  inactiveName="account-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen name="notifications" options={detailHeaderOptions()} />
          <Tabs.Screen name="salon/[id]" options={detailHeaderOptions()} />
          <Tabs.Screen name="booking/[salonId]" options={detailHeaderOptions()} />
          <Tabs.Screen name="voucher/[appointmentId]" options={detailHeaderOptions()} />
        </Tabs>
      </SafeAreaView>
    </RoleGuard>
  );
}
