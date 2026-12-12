import { useEffect, useState } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { authApi } from "@/api/auth";
import { useAuthStore } from "@/store/authStore";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

let lastRegisteredToken: string | null = null;

export function getLastRegisteredPushToken(): string | null {
  return lastRegisteredToken;
}

export async function scheduleLocalReminder(
  title: string,
  body: string,
  seconds = 1,
): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL ?? ("timeInterval" as const),
        seconds: Math.max(1, seconds),
      } as Notifications.NotificationTriggerInput,
    });
  } catch {
    // Graceful no-op when local notifications are unavailable
  }
}

export function usePushRegistration() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const userId = useAuthStore((s) => s.user?.id);
  const [pushFallbackLocalOnly, setPushFallbackLocalOnly] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      return;
    }

    let cancelled = false;

    async function register() {
      try {
        const perm = await Notifications.getPermissionsAsync();
        let status = perm.status;
        if (status !== "granted") {
          const req = await Notifications.requestPermissionsAsync();
          status = req.status;
        }
        if (status !== "granted") {
          if (!cancelled) setPushFallbackLocalOnly(true);
          return;
        }

        const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
        const tokenRes = await Notifications.getExpoPushTokenAsync(
          projectId ? { projectId } : undefined,
        );
        const token = tokenRes.data;
        if (token && !cancelled) {
          lastRegisteredToken = token;
          const platform = Platform.OS === "ios" ? "IOS" : "ANDROID";
          await authApi.registerDeviceToken(token, platform);
          setPushFallbackLocalOnly(false);
        }
      } catch {
        // Android Expo Go throws on remote push token lookup -> graceful local fallback
        if (!cancelled) {
          setPushFallbackLocalOnly(true);
        }
      }
    }

    void register();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, userId]);

  return { pushFallbackLocalOnly };
}
