import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { apiClient, configureAuthHooks } from "@/api/client";

describe("single-flight 401 refresh interceptor", () => {
  const originalEnv = process.env.EXPO_PUBLIC_USE_MOCK_API;
  const originalDefaultAdapter = apiClient.defaults.adapter;

  afterEach(() => {
    process.env.EXPO_PUBLIC_USE_MOCK_API = originalEnv;
    apiClient.defaults.adapter = originalDefaultAdapter;
  });

  it("batches 3 concurrent 401 responses into a single /auth/refresh/ call and retries all", async () => {
    process.env.EXPO_PUBLIC_USE_MOCK_API = "false";

    let accessToken = "expired-access";
    let refreshToken = "valid-refresh";
    let refreshCalls = 0;
    const clearSessionMock = jest.fn();

    configureAuthHooks({
      getAccessToken: () => accessToken,
      getRefreshToken: () => refreshToken,
      onTokensRefreshed: (newAccess, newRefresh) => {
        accessToken = newAccess;
        if (newRefresh) refreshToken = newRefresh;
      },
      onRefreshFailure: clearSessionMock,
    });

    const testAdapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
      const url = config.url ?? "";
      if (url.includes("/auth/refresh/")) {
        expect(config.headers?.Authorization).toBeUndefined();
        refreshCalls += 1;
        return {
          status: 200,
          statusText: "OK",
          headers: {},
          config,
          data: { access: "fresh-access", refresh: "fresh-refresh" },
        };
      }

      const authHeader = config.headers?.Authorization as string | undefined;
      if (authHeader === "Bearer fresh-access") {
        return {
          status: 200,
          statusText: "OK",
          headers: {},
          config,
          data: { ok: url },
        };
      }

      throw new AxiosError(
        "Unauthorized",
        "401",
        config,
        undefined,
        {
          status: 401,
          statusText: "Unauthorized",
          headers: {},
          config: config as InternalAxiosRequestConfig & { headers: AxiosHeaders },
          data: { detail: "Token expired" },
        },
      );
    };

    apiClient.defaults.adapter = testAdapter;

    const [r1, r2, r3] = await Promise.all([
      apiClient.get("/salons/"),
      apiClient.get("/categories/"),
      apiClient.get("/appointments/"),
    ]);

    expect(refreshCalls).toBe(1);
    expect(clearSessionMock).not.toHaveBeenCalled();
    expect(r1.data).toEqual({ ok: "/salons/" });
    expect(r2.data).toEqual({ ok: "/categories/" });
    expect(r3.data).toEqual({ ok: "/appointments/" });
  });

  it("clears session once without infinite retry when /auth/refresh/ fails", async () => {
    process.env.EXPO_PUBLIC_USE_MOCK_API = "false";

    const clearSessionMock = jest.fn();
    let refreshCalls = 0;

    configureAuthHooks({
      getAccessToken: () => "expired",
      getRefreshToken: () => "bad-refresh",
      onTokensRefreshed: jest.fn(),
      onRefreshFailure: clearSessionMock,
    });

    const failingAdapter: AxiosAdapter = async (config) => {
      if ((config.url ?? "").includes("/auth/refresh/")) {
        refreshCalls += 1;
      }
      throw new AxiosError(
        "Unauthorized",
        "401",
        config,
        undefined,
        {
          status: 401,
          statusText: "Unauthorized",
          headers: {},
          config: config as InternalAxiosRequestConfig & { headers: AxiosHeaders },
          data: { detail: "Invalid token" },
        },
      );
    };

    apiClient.defaults.adapter = failingAdapter;

    await expect(apiClient.get("/appointments/")).rejects.toMatchObject({ status: 401 });
    expect(refreshCalls).toBe(1);
    expect(clearSessionMock).toHaveBeenCalledTimes(1);
  });
});
