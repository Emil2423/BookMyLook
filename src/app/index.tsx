import React from "react";
import { View, StyleSheet } from "react-native";
import { ActivityIndicator } from "react-native-paper";
import { Redirect } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { roleHomeRoute } from "@/utils/role";

export default function IndexScreen() {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const role = useAuthStore((s) => s.role);

  if (!isHydrated) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!isAuthenticated || !role) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Redirect href={roleHomeRoute(role) as never} />;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
