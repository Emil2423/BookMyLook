import React from "react";
import { Tabs } from "expo-router";
import { useTheme } from "react-native-paper";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { HeaderBackButton } from "@/components/HeaderBackButton";
import { RoleGuard } from "@/components/RoleGuard";

export default function OwnerLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const hiddenHeaderOptions = {
    href: null as null,
    headerShown: true,
    title: "",
    headerShadowVisible: false,
    headerStyle: { backgroundColor: theme.colors.background },
    headerTintColor: theme.colors.onSurface,
    headerLeft: () => <HeaderBackButton fallbackHref="/(owner)/overview" />,
  };

  return (
    <RoleGuard allowedRoles={["OWNER"]}>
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
            name="overview"
            options={{
              title: t("tabs.owner.overview"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="storefront-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="calendar"
            options={{
              title: t("tabs.owner.calendar"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="calendar-month-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="services"
            options={{
              title: t("tabs.owner.services"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="scissors-cutting"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="staff"
            options={{
              title: t("tabs.owner.staff"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="account-group-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="analytics"
            options={{
              title: t("tabs.owner.analytics"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="chart-bar"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen name="salon-form" options={hiddenHeaderOptions} />
          <Tabs.Screen name="notifications" options={hiddenHeaderOptions} />
          <Tabs.Screen name="profile" options={hiddenHeaderOptions} />
        </Tabs>
      </SafeAreaView>
    </RoleGuard>
  );
}
