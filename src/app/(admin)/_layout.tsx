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

export default function AdminLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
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
            name="approvals"
            options={{
              title: t("tabs.admin.approvals"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="shield-check"
                  inactiveName="shield-check-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="moderation"
            options={{
              title: t("tabs.admin.moderation"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="account-lock"
                  inactiveName="account-lock-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="categories"
            options={{
              title: t("tabs.admin.categories"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="shape"
                  inactiveName="shape-outline"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="audit-logs"
            options={{
              title: t("tabs.admin.auditLogs"),
              tabBarIcon: ({ focused, color, size }) => (
                <AnimatedTabIcon
                  focused={focused}
                  activeName="history"
                  inactiveName="history"
                  color={typeof color === "string" ? color : theme.colors.onSurfaceVariant}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              href: null,
              headerShown: true,
              title: "",
              headerShadowVisible: false,
              headerStyle: { backgroundColor: theme.colors.background },
              headerTintColor: theme.colors.onSurface,
              headerLeft: () => <HeaderBackButton fallbackHref="/(admin)/approvals" />,
            }}
          />
        </Tabs>
      </SafeAreaView>
    </RoleGuard>
  );
}
