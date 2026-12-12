import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ownerApi, type SalonUpsertPayload, type ServiceUpsertPayload } from "@/api/owner";
import { salonsApi } from "@/api/salons";
import { staffApi } from "@/api/staff";
import { useOwnerStore } from "@/store/ownerStore";
import type { AppointmentStatus, PaymentMethod } from "@/types/enums";
import type {
  LocalFileAsset,
  SalonOperatingHour,
  StaffProfile,
  StaffShift,
  StaffTimeOff,
} from "@/types/models";

export function useOwnerSalonsQuery() {
  return useQuery({
    queryKey: ["owner", "salons"],
    queryFn: () => ownerApi.listSalons(),
  });
}

export function useActiveOwnerSalon() {
  const salonsQuery = useOwnerSalonsQuery();
  const selectedSalonId = useOwnerStore((s) => s.selectedSalonId);
  const setSelectedSalonId = useOwnerStore((s) => s.setSelectedSalonId);

  const salons = salonsQuery.data ?? [];
  const activeSalon = salons.find((s) => s.id === selectedSalonId) ?? salons[0] ?? null;

  return {
    salonsQuery,
    salons,
    activeSalon,
    isSuspended: activeSalon?.status === "SUSPENDED",
    setSelectedSalonId,
  };
}

export function useCategoriesQuery() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => salonsApi.getCategories(),
  });
}

export function useCreateSalonMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SalonUpsertPayload) => ownerApi.createSalon(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useUpdateSalonMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      salonId,
      payload,
    }: {
      salonId: number;
      payload: Partial<SalonUpsertPayload>;
    }) => ownerApi.updateSalon(salonId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useSaveOperatingHoursMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      salonId,
      operatingHours,
    }: {
      salonId: number;
      operatingHours: Omit<SalonOperatingHour, "id" | "salon_id">[];
    }) => ownerApi.saveOperatingHours(salonId, operatingHours),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
      void queryClient.invalidateQueries({ queryKey: ["salon"] });
    },
  });
}

export function useUploadSalonPhotoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ salonId, image }: { salonId: number; image: LocalFileAsset }) =>
      ownerApi.uploadPhoto(salonId, image),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useDeleteSalonPhotoMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ salonId, photoId }: { salonId: number; photoId: number }) =>
      ownerApi.deletePhoto(salonId, photoId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useOwnerServicesQuery(salonId: number | null) {
  return useQuery({
    queryKey: ["owner", "services", salonId],
    queryFn: () => ownerApi.listServices(salonId as number),
    enabled: salonId !== null,
  });
}

export function useCreateServiceMutation(salonId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ServiceUpsertPayload) =>
      ownerApi.createService(salonId as number, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useUpdateServiceMutation(salonId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      serviceId,
      payload,
    }: {
      serviceId: number;
      payload: Partial<ServiceUpsertPayload>;
    }) => ownerApi.updateService(salonId as number, serviceId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useDeleteServiceMutation(salonId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (serviceId: number) => ownerApi.deleteService(salonId as number, serviceId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useOwnerStaffQuery(salonId: number | null) {
  return useQuery({
    queryKey: ["owner", "staff", salonId],
    queryFn: () => ownerApi.listStaff(salonId as number),
    enabled: salonId !== null,
  });
}

export function useAddStaffMutation(salonId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      email: string;
      full_name?: string;
      phone?: string;
      password?: string;
      specialization?: string;
      bio?: string;
      service_ids: number[];
    }) => ownerApi.addStaff(salonId as number, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
  });
}

export function useUpdateStaffMutation(salonId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      staffId,
      payload,
    }: {
      staffId: number;
      payload: Partial<Pick<StaffProfile, "specialization" | "bio" | "service_ids" | "is_active">>;
    }) => ownerApi.updateStaff(salonId as number, staffId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useRemoveStaffMutation(salonId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (staffId: number) => ownerApi.removeStaff(salonId as number, staffId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
    },
  });
}

export function useAddStaffShiftMutation(salonId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      staffId,
      payload,
    }: {
      staffId: number;
      payload: Omit<StaffShift, "id" | "staff_id">;
    }) => ownerApi.addStaffShift(salonId as number, staffId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
    },
  });
}

export function useAddStaffTimeOffMutation(salonId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      staffId,
      payload,
    }: {
      staffId: number;
      payload: Omit<StaffTimeOff, "id" | "staff_id">;
    }) => ownerApi.addStaffTimeOff(salonId as number, staffId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
    },
  });
}

export function useOwnerScheduleQuery(
  params?: { from?: string; to?: string },
  enabled = true,
) {
  return useQuery({
    queryKey: ["owner", "schedule", params ?? {}],
    queryFn: () => staffApi.getSchedule(params),
    enabled,
  });
}

export function useOwnerUpdateAppointmentStatusMutation() {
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
    }) => ownerApi.updateAppointmentStatus(appointmentId, { status, reason }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
  });
}

export function useOwnerSettlePaymentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      appointmentId,
      method,
    }: {
      appointmentId: number;
      method: PaymentMethod;
    }) => ownerApi.settleAppointmentPayment(appointmentId, method),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner"] });
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
  });
}

export function useOwnerAnalyticsQuery(salonId: number | null, period: "daily" | "monthly") {
  return useQuery({
    queryKey: ["owner", "analytics", salonId, period],
    queryFn: () => ownerApi.getAnalytics(salonId as number, period),
    enabled: salonId !== null,
  });
}
