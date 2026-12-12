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
