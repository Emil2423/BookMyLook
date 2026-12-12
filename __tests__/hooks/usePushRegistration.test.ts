import * as Notifications from "expo-notifications";
import { renderHook, waitFor } from "@testing-library/react-native";
import { authApi } from "@/api/auth";
import { resetMockDb, getMockDb } from "@/api/mock/db";
import { usePushRegistration, scheduleLocalReminder } from "@/hooks/usePushRegistration";
import { useLogout } from "@/features/auth/useAuthMutations";
import { useAuthStore } from "@/store/authStore";

describe("usePushRegistration & useLogout", () => {
  beforeEach(async () => {
    resetMockDb();
    await useAuthStore.getState().clearSession();
    jest.clearAllMocks();
  });

  it("registers device push token on authenticated mount", async () => {
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);

    await renderHook(() => usePushRegistration());

    await waitFor(() => {
      expect(getMockDb().deviceTokens.length).toBe(1);
    });
    expect(getMockDb().deviceTokens[0].expo_push_token).toBe("ExponentPushToken[mock-token-123]");
  });

  it("falls back cleanly without crashing when Expo Go remote push token fails", async () => {
    jest
      .spyOn(Notifications, "getExpoPushTokenAsync")
      .mockRejectedValueOnce(new Error("Expo Go Android does not support remote push tokens"));

    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);

    const { result } = await renderHook(() => usePushRegistration());

    await waitFor(() => {
      expect(result.current.pushFallbackLocalOnly).toBe(true);
    });

    await scheduleLocalReminder("Reminder", "Appointment in 2 hours");
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalled();
  });

  it("deletes device token best-effort on logout and always clears session", async () => {
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);

    jest.spyOn(authApi, "deleteDeviceToken").mockRejectedValueOnce(new Error("Network down"));

    const { result } = await renderHook(() => useLogout());
    await result.current.logout("ExponentPushToken[mock-token-123]");

    expect(authApi.deleteDeviceToken).toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
