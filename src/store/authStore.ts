import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { authApi } from "@/api/auth";
import { configureAuthHooks } from "@/api/client";
import { normalizeApiError } from "@/api/errors";
import { setMockSessionToken } from "@/api/mock/adapter";
import type { UserRole } from "@/types/enums";
import type { User } from "@/types/models";
import { normalizeRole } from "@/utils/role";

const ACCESS_TOKEN_KEY = "bookmylook_access_token";
const REFRESH_TOKEN_KEY = "bookmylook_refresh_token";
const USER_CACHE_KEY = "bookmylook_user_cache";

interface AuthState {
  user: User | null;
  role: UserRole | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  setSession: (payload: { access: string; refresh: string; user?: User }) => Promise<void>;
  updateTokens: (access: string, refresh?: string) => Promise<void>;
  refreshUser: () => Promise<User | null>;
  clearSession: () => Promise<void>;
  hydrate: () => Promise<void>;
}

async function readSecure(key: string): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      return await AsyncStorage.getItem(key);
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function persistSecure(key: string, value: string | null): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (value === null) {
        await AsyncStorage.removeItem(key);
      } else {
        await AsyncStorage.setItem(key, value);
      }
      return;
    }
    if (value === null) {
      await SecureStore.deleteItemAsync(key);
    } else {
      await SecureStore.setItemAsync(key, value);
    }
  } catch {
    // Web or constrained environments may not persist storage
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  role: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isHydrated: false,

  setSession: async ({ access, refresh, user }) => {
    setMockSessionToken(access);
    set({
      accessToken: access,
      refreshToken: refresh,
    });

    try {
      const resolvedUser = user
        ? { ...user, role: normalizeRole(user.role) }
        : await authApi.me();

      await Promise.all([
        persistSecure(ACCESS_TOKEN_KEY, access),
        persistSecure(REFRESH_TOKEN_KEY, refresh),
        persistSecure(USER_CACHE_KEY, JSON.stringify(resolvedUser)),
      ]);

      set({
        user: resolvedUser,
        role: normalizeRole(resolvedUser.role),
        accessToken: access,
        refreshToken: refresh,
        isAuthenticated: true,
        isHydrated: true,
      });
    } catch (err) {
      await get().clearSession();
      throw err;
    }
  },

  updateTokens: async (access, refresh) => {
    const nextRefresh = refresh ?? get().refreshToken;
    setMockSessionToken(access);
    await Promise.all([
      persistSecure(ACCESS_TOKEN_KEY, access),
      persistSecure(REFRESH_TOKEN_KEY, nextRefresh),
    ]);
    set({
      accessToken: access,
      refreshToken: nextRefresh,
    });
  },

  refreshUser: async () => {
    try {
      const me = await authApi.me();
      await persistSecure(USER_CACHE_KEY, JSON.stringify(me));
      set({
        user: me,
        role: normalizeRole(me.role),
        isAuthenticated: true,
      });
      return me;
    } catch {
      return null;
    }
  },

  clearSession: async () => {
    setMockSessionToken(null);
    await Promise.all([
      persistSecure(ACCESS_TOKEN_KEY, null),
      persistSecure(REFRESH_TOKEN_KEY, null),
      persistSecure(USER_CACHE_KEY, null),
    ]);
    set({
      user: null,
      role: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isHydrated: true,
    });
  },

  hydrate: async () => {
    try {
      const [access, refresh, cachedUserRaw] = await Promise.all([
        readSecure(ACCESS_TOKEN_KEY),
        readSecure(REFRESH_TOKEN_KEY),
        readSecure(USER_CACHE_KEY),
      ]);

      if (!access || !refresh) {
        set({ isHydrated: true, isAuthenticated: false });
        return;
      }

      setMockSessionToken(access);
      set({
        accessToken: access,
        refreshToken: refresh,
        isAuthenticated: true,
      });

      try {
        const me = await authApi.me();
        await persistSecure(USER_CACHE_KEY, JSON.stringify(me));
        set({
          user: me,
          role: normalizeRole(me.role),
          isAuthenticated: true,
          isHydrated: true,
        });
      } catch (err) {
        const { status } = normalizeApiError(err);
        const tokensStillActive = Boolean(get().accessToken && get().refreshToken);
        if (cachedUserRaw && tokensStillActive && status !== 401 && status !== 403) {
          const parsed = JSON.parse(cachedUserRaw) as User;
          set({
            user: parsed,
            role: normalizeRole(parsed.role),
            isAuthenticated: true,
            isHydrated: true,
          });
        } else {
          await get().clearSession();
        }
      }
    } catch {
      set({ isHydrated: true });
    }
  },
}));

configureAuthHooks({
  getAccessToken: () => useAuthStore.getState().accessToken,
  getRefreshToken: () => useAuthStore.getState().refreshToken,
  onTokensRefreshed: (access, refresh) => useAuthStore.getState().updateTokens(access, refresh),
  onRefreshFailure: () => useAuthStore.getState().clearSession(),
});
