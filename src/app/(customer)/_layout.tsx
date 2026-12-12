import React from "react";
import { Tabs } from "expo-router";
import { useTheme } from "react-native-paper";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { HeaderBackButton } from "@/components/HeaderBackButton";
import { RoleGuard } from "@/components/RoleGuard";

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
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: theme.colors.primary,
            tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
            tabBarLabelStyle: {
              fontSize: 11,
              fontFamily: "PlusJakartaSans_600SemiBold",
              lineHeight: 14,
            },
            tabBarStyle: {
              backgroundColor: theme.colors.surface,
              borderTopColor: theme.colors.outlineVariant,
              borderTopWidth: 1,
              height: 64 + insets.bottom,
              paddingTop: 4,
              paddingBottom: Math.max(insets.bottom, 6),
            },
          }}
        >
          <Tabs.Screen
            name="explore"
            options={{
              title: t("tabs.customer.explore"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="compass-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="bookings"
            options={{
              title: t("tabs.customer.bookings"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="calendar-check-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="favorites"
            options={{
              title: t("tabs.customer.favorites"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="heart-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: t("tabs.customer.profile"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="account-outline"
                  color={typeof color === "string" ? color : undefined}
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
