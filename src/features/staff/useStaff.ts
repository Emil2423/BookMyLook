import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { staffApi } from "@/api/staff";
import { useAuthStore } from "@/store/authStore";
import type { AppointmentStatus, PaymentMethod } from "@/types/enums";
import type { JoinSalonPayload } from "@/types/models";

export function useStaffScheduleQuery(
  params?: { from?: string; to?: string },
  enabled = true,
) {
  return useQuery({
    queryKey: ["staff", "schedule", params ?? {}],
    queryFn: () => staffApi.getSchedule(params),
    enabled,
  });
}

export function useJoinSalonMutation() {
  const queryClient = useQueryClient();
  const refreshUser = useAuthStore((s) => s.refreshUser);

  return useMutation({
    mutationFn: (payload: JoinSalonPayload) => staffApi.joinSalon(payload),
    onSuccess: async () => {
      await refreshUser();
      await queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
  });
}

export function useStaffUpdateAppointmentStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      appointmentId,
      status,
      reason,
    }: {
      appointmentId: number;
      status: AppointmentStatus;
      reason?: string;
    }) => staffApi.updateAppointmentStatus(appointmentId, { status, reason }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
    },
  });
}

export function useStaffSettlePaymentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      appointmentId,
      method,
    }: {
      appointmentId: number;
      method: PaymentMethod;
    }) => staffApi.settlePayment(appointmentId, method),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
    },
  });
}
