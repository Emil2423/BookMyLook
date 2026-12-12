import React, { useEffect } from "react";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { I18nextProvider } from "react-i18next";
import i18n from "@/i18n";
import { useAppTheme } from "@/hooks/useAppTheme";
import { usePushRegistration } from "@/hooks/usePushRegistration";
import { useAuthStore } from "@/store/authStore";
import { usePreferencesStore } from "@/store/preferencesStore";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function PushRegistrationBridge() {
  usePushRegistration();
  return null;
}

export default function RootLayout() {
  const { theme, isDark } = useAppTheme();
  const hydratePreferences = usePreferencesStore((s) => s.hydrate);
  const hydrateAuth = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    void hydratePreferences();
    void hydrateAuth();
  }, [hydratePreferences, hydrateAuth]);

  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <PaperProvider theme={theme}>
            <PushRegistrationBridge />
            <StatusBar style={isDark ? "light" : "dark"} />
            <Slot />
          </PaperProvider>
        </QueryClientProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}
