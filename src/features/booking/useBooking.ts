import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { appointmentsApi } from "@/api/appointments";
import { salonsApi } from "@/api/salons";
import type { CreateAppointmentPayload, ReschedulePayload } from "@/types/models";

export function useSalonSlotsQuery(
  salonId: number,
  date: string,
  serviceIds: number[],
  staffId?: number | null,
) {
  return useQuery({
    queryKey: ["salon", salonId, "slots", date, serviceIds, staffId ?? "any"],
    queryFn: () =>
      salonsApi.getSlots(salonId, {
        date,
        service_ids: serviceIds,
        staff_id: staffId ?? undefined,
      }),
    enabled: salonId > 0 && Boolean(date) && serviceIds.length > 0,
  });
}

export function useCreateAppointmentMutation(salonId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAppointmentPayload) => appointmentsApi.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["salon", salonId, "slots"] });
    },
    onError: (error: { status?: number }) => {
      if (error?.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ["salon", salonId, "slots"] });
      }
    },
  });
}

export function useVoucherQuery(appointmentId: number) {
  return useQuery({
    queryKey: ["appointment", appointmentId, "voucher"],
    queryFn: () => appointmentsApi.getVoucher(appointmentId),
    enabled: appointmentId > 0,
  });
}

export function useCustomerAppointmentsQuery() {
  return useQuery({
    queryKey: ["appointments"],
    queryFn: () => appointmentsApi.list(),
  });
}

export function useCancelAppointmentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ appointmentId, reason }: { appointmentId: number; reason?: string }) =>
      appointmentsApi.cancel(appointmentId, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useRescheduleAppointmentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      appointmentId,
      payload,
    }: {
      appointmentId: number;
      payload: ReschedulePayload;
    }) => appointmentsApi.reschedule(appointmentId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
