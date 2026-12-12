import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { staffApi } from "@/api/staff";
import { useAuthStore } from "@/store/authStore";
import type { AppointmentStatus, PaymentMethod, TimeOffType } from "@/types/enums";
import type { JoinSalonPayload, LocalFileAsset, StaffShift } from "@/types/models";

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

export function useStaffShiftsQuery(enabled = true) {
  return useQuery({
    queryKey: ["staff", "shifts"],
    queryFn: () => staffApi.listShifts(),
    enabled,
  });
}

export function useCreateShiftMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<StaffShift, "id" | "staff_id">) => staffApi.createShift(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useDeleteShiftMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (shiftId: number) => staffApi.deleteShift(shiftId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useStaffTimeOffQuery(enabled = true) {
  return useQuery({
    queryKey: ["staff", "time-off"],
    queryFn: () => staffApi.listTimeOff(),
    enabled,
  });
}

export function useCreateTimeOffMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      start_datetime: string;
      end_datetime: string;
      type: TimeOffType;
      reason?: string;
    }) => staffApi.createTimeOff(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useDeleteTimeOffMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (timeOffId: number) => staffApi.deleteTimeOff(timeOffId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useStaffPortfolioQuery(enabled = true) {
  return useQuery({
    queryKey: ["staff", "portfolio"],
    queryFn: () => staffApi.listPortfolioPhotos(),
    enabled,
  });
}

export function useUploadPortfolioPhotoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ image, caption }: { image: LocalFileAsset; caption?: string }) =>
      staffApi.uploadPortfolioPhoto(image, caption),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useDeletePortfolioPhotoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (photoId: number) => staffApi.deletePortfolioPhoto(photoId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}
