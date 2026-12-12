import { create, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { normalizeApiError } from "./errors";
import { mockAdapter } from "./mock/adapter";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:8000/api";

export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export function isMockApiEnabled(): boolean {
  return process.env.EXPO_PUBLIC_USE_MOCK_API === "true";
}

interface AuthHooks {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  onTokensRefreshed: (access: string, refresh?: string) => Promise<void> | void;
  onRefreshFailure: () => Promise<void> | void;
}

let authHooks: AuthHooks = {
  getAccessToken: () => null,
  getRefreshToken: () => null,
  onTokensRefreshed: () => undefined,
  onRefreshFailure: () => undefined,
};

/** Wires Zustand authStore token access & refresh lifecycle without circular imports. */
export function configureAuthHooks(hooks: AuthHooks): void {
  authHooks = hooks;
}

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshInFlight: Promise<string> | null = null;

function resolveTransportAdapter(): AxiosAdapter | undefined {
  return isMockApiEnabled() ? mockAdapter : undefined;
}

export const apiClient = create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const activeAdapter = resolveTransportAdapter();
  if (activeAdapter) {
    config.adapter = activeAdapter;
  }

  const url = config.url ?? "";
  const isAuthEndpoint =
    url.includes("/auth/login") ||
    url.includes("/auth/register") ||
    url.includes("/auth/refresh");

  const token = authHooks.getAccessToken();
  if (token && !isAuthEndpoint && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config as RetryableConfig | undefined;
    const status = error?.response?.status;
    const url = original?.url ?? "";

    if (
      status === 401 &&
      original &&
      !original._retry &&
      !url.includes("/auth/login") &&
      !url.includes("/auth/register") &&
      !url.includes("/auth/refresh")
    ) {
      const refresh = authHooks.getRefreshToken();
      if (!refresh) {
        await authHooks.onRefreshFailure();
        return Promise.reject(normalizeApiError(error));
      }

      original._retry = true;
      try {
        if (!refreshInFlight) {
          refreshInFlight = apiClient
            .post<{ access: string; refresh?: string }>(
              "/auth/refresh/",
              { refresh },
              { adapter: resolveTransportAdapter() },
            )
            .then(async (res) => {
              const newAccess = res.data.access;
              await authHooks.onTokensRefreshed(newAccess, res.data.refresh);
              return newAccess;
            })
            .finally(() => {
              refreshInFlight = null;
            });
        }

        const freshAccess = await refreshInFlight;
        original.headers.Authorization = `Bearer ${freshAccess}`;
        return await apiClient.request(original);
      } catch (refreshError) {
        await authHooks.onRefreshFailure();
        return Promise.reject(normalizeApiError(refreshError));
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);
