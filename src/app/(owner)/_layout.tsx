import React from "react";
import { Tabs } from "expo-router";
import { useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { HeaderBackButton } from "@/components/HeaderBackButton";
import { RoleGuard } from "@/components/RoleGuard";
import { AnimatedTabIcon, AppTabBar } from "@/components/motion";

export default function OwnerLayout() {
  const { t } = useTranslation();
  const theme = useTheme();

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
          tabBar={(props) => <AppTabBar {...props} />}
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: theme.colors.primary,
            tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
          }}
        >
          <Tabs.Screen
            name="overview"
            options={{
              title: t("tabs.owner.overview"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="storefront"
                  inactiveName="storefront-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="calendar"
            options={{
              title: t("tabs.owner.calendar"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="calendar-month"
                  inactiveName="calendar-month-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="services"
            options={{
              title: t("tabs.owner.services"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="scissors-cutting"
                  inactiveName="scissors-cutting"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="staff"
            options={{
              title: t("tabs.owner.staff"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="account-group"
                  inactiveName="account-group-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="analytics"
            options={{
              title: t("tabs.owner.analytics"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="chart-bar"
                  inactiveName="chart-bar"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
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
