import type { DevicePlatform } from "@/types/enums";
import type {
  AuthResponse,
  DeviceToken,
  LoginPayload,
  RegisterPayload,
  User,
} from "@/types/models";
import { normalizeRole } from "@/utils/role";
import { apiClient } from "./client";

function normalizeUser(user: User): User {
  return {
    ...user,
    role: normalizeRole(user.role),
  };
}

export const authApi = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>("/auth/login/", payload);
    return {
      ...data,
      user: data.user ? normalizeUser(data.user) : undefined,
    };
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse | User>("/auth/register/", payload);
    if ("access" in data && data.access) {
      return {
        ...data,
        user: data.user ? normalizeUser(data.user) : undefined,
      };
    }
    // Fallback if live DRF register returns user object without tokens
    const loginRes = await authApi.login({
      email: payload.email,
      password: payload.password,
    });
    return {
      ...loginRes,
      user: loginRes.user ?? normalizeUser(data as User),
    };
  },

  async me(): Promise<User> {
    const { data } = await apiClient.get<User>("/auth/me/");
    return normalizeUser(data);
  },

  async updateMe(payload: Partial<Pick<User, "full_name" | "phone">>): Promise<User> {
    const { data } = await apiClient.patch<User>("/auth/me/", payload);
    return normalizeUser(data);
  },

  async registerDeviceToken(expoPushToken: string, platform: DevicePlatform): Promise<DeviceToken> {
    const { data } = await apiClient.post<DeviceToken>("/auth/device-tokens/", {
      expo_push_token: expoPushToken,
      platform,
    });
    return data;
  },

  async deleteDeviceToken(expoPushToken: string): Promise<void> {
    await apiClient.delete("/auth/device-tokens/", {
      data: { expo_push_token: expoPushToken },
      params: { expo_push_token: expoPushToken },
    });
  },
};
