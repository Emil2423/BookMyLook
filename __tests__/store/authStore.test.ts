import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { useAuthStore } from "@/store/authStore";
import { authApi } from "@/api/auth";
import { resetMockDb } from "@/api/mock/db";
import type { User } from "@/types/models";

describe("useAuthStore", () => {
  beforeEach(async () => {
    resetMockDb();
    await useAuthStore.getState().clearSession();
    jest.clearAllMocks();
  });

  it("normalizes incoming ROLE_* claim, persists tokens, and clears on logout", async () => {
    const rawUser = {
      id: 3,
      full_name: "Murad Hasanov",
      email: "owner@bookmylook.az",
      phone: "+994554445566",
      role: "ROLE_OWNER" as unknown as User["role"],
      is_active: true,
      created_at: new Date().toISOString(),
      last_login: null,
    };

    await useAuthStore.getState().setSession({
      access: "acc-1",
      refresh: "ref-1",
      user: rawUser,
    });

    const state = useAuthStore.getState();
    expect(state.role).toBe("OWNER");
    expect(state.isAuthenticated).toBe(true);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith("bookmylook_access_token", "acc-1");
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith("bookmylook_refresh_token", "ref-1");

    await useAuthStore.getState().clearSession();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith("bookmylook_access_token");
  });

  it("hydrates tokens from SecureStore and fetches /auth/me/", async () => {
    const loginRes = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    await SecureStore.setItemAsync("bookmylook_access_token", loginRes.access);
    await SecureStore.setItemAsync("bookmylook_refresh_token", loginRes.refresh);

    useAuthStore.setState({
      user: null,
      role: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isHydrated: false,
    });

    await useAuthStore.getState().hydrate();
    const state = useAuthStore.getState();
    expect(state.isHydrated).toBe(true);
    expect(state.isAuthenticated).toBe(true);
    expect(state.user?.email).toBe("customer@bookmylook.az");
    expect(state.role).toBe("CUSTOMER");
  });

  it("updates rotated tokens, refreshes user profile, and handles offline/empty hydration", async () => {
    const loginRes = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(loginRes);
    await useAuthStore.getState().updateTokens("mock-access-1-updated", "mock-refresh-1-updated");
    expect(useAuthStore.getState().accessToken).toBe("mock-access-1-updated");
    expect(useAuthStore.getState().refreshToken).toBe("mock-refresh-1-updated");

    const refreshed = await useAuthStore.getState().refreshUser();
    expect(refreshed?.email).toBe("customer@bookmylook.az");

    jest.spyOn(authApi, "me").mockRejectedValueOnce(new Error("Network offline"));
    useAuthStore.setState({ user: null, isAuthenticated: false, isHydrated: false });
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user?.email).toBe("customer@bookmylook.az");

    await useAuthStore.getState().clearSession();
    useAuthStore.setState({ isHydrated: false });
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState().isHydrated).toBe(true);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it("does not resurrect stale cached user when hydrate gets 401 or clearSession cleared tokens", async () => {
    const fakeUser: User = {
      id: 1,
      full_name: "Aysel Mammadova",
      email: "customer@bookmylook.az",
      phone: "+994502101122",
      role: "CUSTOMER",
      is_active: true,
      created_at: new Date().toISOString(),
      last_login: null,
    };
    await SecureStore.setItemAsync("bookmylook_access_token", "expired-access");
    await SecureStore.setItemAsync("bookmylook_refresh_token", "expired-refresh");
    await SecureStore.setItemAsync("bookmylook_user_cache", JSON.stringify(fakeUser));

    jest.spyOn(authApi, "me").mockImplementationOnce(async () => {
      await useAuthStore.getState().clearSession();
      throw { status: 401, message: "Token revoked", fieldErrors: {} };
    });

    await useAuthStore.getState().hydrate();
    const state = useAuthStore.getState();
    expect(state.isHydrated).toBe(true);
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
    expect(state.accessToken).toBeNull();
  });

  it("clears session in setSession if /auth/me/ fails when user is omitted", async () => {
    jest.spyOn(authApi, "me").mockRejectedValueOnce({
      status: 401,
      message: "Unauthorized",
      fieldErrors: {},
    });

    await expect(
      useAuthStore.getState().setSession({ access: "bad-acc", refresh: "bad-ref" }),
    ).rejects.toMatchObject({ status: 401 });

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.accessToken).toBeNull();
    expect(state.user).toBeNull();
  });

  it("uses AsyncStorage for session persistence and hydration on web", async () => {
    const originalDescriptor = Object.getOwnPropertyDescriptor(Platform, "OS");
    Object.defineProperty(Platform, "OS", { value: "web", configurable: true });
    try {
      await AsyncStorage.clear();
      const loginRes = await authApi.login({
        email: "customer@bookmylook.az",
        password: "Password123!",
      });

      await useAuthStore.getState().setSession(loginRes);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        "bookmylook_access_token",
        loginRes.access,
      );
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        "bookmylook_refresh_token",
        loginRes.refresh,
      );
      expect(SecureStore.setItemAsync).not.toHaveBeenCalled();

      useAuthStore.setState({
        user: null,
        role: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isHydrated: false,
      });

      await useAuthStore.getState().hydrate();
      const state = useAuthStore.getState();
      expect(state.isHydrated).toBe(true);
      expect(state.isAuthenticated).toBe(true);
      expect(state.user?.email).toBe("customer@bookmylook.az");
      expect(AsyncStorage.getItem).toHaveBeenCalledWith("bookmylook_access_token");

      await useAuthStore.getState().clearSession();
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith("bookmylook_access_token");
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(Platform, "OS", originalDescriptor);
      }
    }
  });
});
