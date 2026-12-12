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
});
