import React from "react";
import { Tabs } from "expo-router";
import { useTheme } from "react-native-paper";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { HeaderBackButton } from "@/components/HeaderBackButton";
import { RoleGuard } from "@/components/RoleGuard";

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
            name="approvals"
            options={{
              title: t("tabs.admin.approvals"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="shield-check-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="moderation"
            options={{
              title: t("tabs.admin.moderation"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="account-lock-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="categories"
            options={{
              title: t("tabs.admin.categories"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="shape-outline"
                  color={typeof color === "string" ? color : undefined}
                  size={size}
                />
              ),
            }}
          />
          <Tabs.Screen
            name="audit-logs"
            options={{
              title: t("tabs.admin.auditLogs"),
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons
                  name="history"
                  color={typeof color === "string" ? color : undefined}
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
