import React from "react";
import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/RoleGuard";

export default function OwnerLayout() {
  const { t } = useTranslation();

  return (
    <RoleGuard allowedRoles={["OWNER"]}>
      <Tabs screenOptions={{ headerShown: false }}>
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
        <Tabs.Screen name="salon-form" options={{ href: null }} />
        <Tabs.Screen name="notifications" options={{ href: null }} />
        <Tabs.Screen name="profile" options={{ href: null }} />
      </Tabs>
    </RoleGuard>
  );
}
