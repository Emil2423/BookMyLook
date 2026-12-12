import React from "react";
import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/RoleGuard";

export default function StaffLayout() {
  const { t } = useTranslation();

  return (
    <RoleGuard allowedRoles={["STAFF"]}>
      <Tabs screenOptions={{ headerShown: false }}>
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
        <Tabs.Screen name="notifications" options={{ href: null }} />
      </Tabs>
    </RoleGuard>
  );
}
