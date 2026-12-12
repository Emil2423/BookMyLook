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
            name="schedule"
            options={{
              title: t("tabs.staff.schedule"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="calendar-clock"
                  inactiveName="calendar-clock-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="availability"
            options={{
              title: t("tabs.staff.availability"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="clock-edit"
                  inactiveName="clock-edit-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="portfolio"
            options={{
              title: t("tabs.staff.portfolio"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="image-multiple"
                  inactiveName="image-multiple-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: t("tabs.staff.profile"),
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
