import React from "react";
import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/RoleGuard";

export default function CustomerLayout() {
  const { t } = useTranslation();

  return (
    <RoleGuard allowedRoles={["CUSTOMER"]}>
      <Tabs screenOptions={{ headerShown: false }}>
        <Tabs.Screen
          name="explore"
          options={{
            title: t("tabs.customer.explore"),
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons
                name="compass-outline"
                color={typeof color === "string" ? color : undefined}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="bookings"
          options={{
            title: t("tabs.customer.bookings"),
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons
                name="calendar-check-outline"
                color={typeof color === "string" ? color : undefined}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="favorites"
          options={{
            title: t("tabs.customer.favorites"),
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons
                name="heart-outline"
                color={typeof color === "string" ? color : undefined}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t("tabs.customer.profile"),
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
        <Tabs.Screen name="salon/[id]" options={{ href: null }} />
        <Tabs.Screen name="booking/[salonId]" options={{ href: null }} />
        <Tabs.Screen name="voucher/[appointmentId]" options={{ href: null }} />
      </Tabs>
    </RoleGuard>
  );
}
