import React from "react";
import { Tabs } from "expo-router";
import { useTheme } from "react-native-paper";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { HeaderBackButton } from "@/components/HeaderBackButton";
import { RoleGuard } from "@/components/RoleGuard";

export default function StaffLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <RoleGuard allowedRoles={["STAFF"]}>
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
            name="schedule"
            options={{
              title: t("tabs.staff.schedule"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="calendar-clock"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="availability"
            options={{
              title: t("tabs.staff.availability"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="clock-edit-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="portfolio"
            options={{
              title: t("tabs.staff.portfolio"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="image-multiple-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: t("tabs.staff.profile"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="account-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="notifications"
            options={{
              href: null,
              headerShown: true,
              title: "",
              headerShadowVisible: false,
              headerStyle: { backgroundColor: theme.colors.background },
              headerTintColor: theme.colors.onSurface,
              headerLeft: () => <HeaderBackButton fallbackHref="/(staff)/schedule" />,
            }}
          />
        </Tabs>
      </SafeAreaView>
    </RoleGuard>
  );
}
