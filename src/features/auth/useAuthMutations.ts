import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/api/auth";
import { getLastRegisteredPushToken } from "@/hooks/usePushRegistration";
import { useAuthStore } from "@/store/authStore";
import type { LoginPayload, RegisterPayload } from "@/types/models";

export function useLoginMutation() {
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const auth = await authApi.login(payload);
      await setSession(auth);
      return useAuthStore.getState().role;
    },
  });
}

export function useRegisterMutation() {
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    mutationFn: async (payload: RegisterPayload) => {
      const auth = await authApi.register(payload);
      await setSession(auth);
      return useAuthStore.getState().role;
    },
  });
}

export function useLogout() {
  const clearSession = useAuthStore((s) => s.clearSession);
  const queryClient = useQueryClient();

  const logout = useCallback(
    async (explicitPushToken?: string | null) => {
      const token = explicitPushToken ?? getLastRegisteredPushToken();
      if (token) {
        try {
          await authApi.deleteDeviceToken(token);
        } catch {
          // Best-effort cleanup
        }
      }
      queryClient.clear();
      await clearSession();
    },
    [clearSession, queryClient],
  );

  return { logout };
}
