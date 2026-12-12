import React from "react";
import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/RoleGuard";

export default function AdminLayout() {
  const { t } = useTranslation();

  return (
    <RoleGuard allowedRoles={["ADMIN"]}>
      <Tabs screenOptions={{ headerShown: false }}>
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
        <Tabs.Screen name="profile" options={{ href: null }} />
      </Tabs>
    </RoleGuard>
  );
}
