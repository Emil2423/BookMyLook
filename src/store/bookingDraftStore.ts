import { create } from "zustand";
import type { Service, StaffProfile, TimeSlot } from "@/types/models";
import { calculateBookingTotals } from "@/utils/booking";
import { toDateKey } from "@/utils/format";

function tomorrowDateKey(): string {
  return toDateKey(new Date(Date.now() + 24 * 60 * 60 * 1000));
}

interface BookingDraftState {
  salonId: number | null;
  selectedServices: Service[];
  selectedStaffId: number | null;
  anyStaffRequested: boolean;
  selectedDate: string;
  selectedSlot: TimeSlot | null;
  customerNote: string;
  setSalon: (salonId: number) => void;
  toggleService: (service: Service, staffRoster?: StaffProfile[]) => void;
  selectStaff: (staff: StaffProfile) => void;
  setAnyStaff: (any: boolean) => void;
  setDate: (date: string) => void;
  setSlot: (slot: TimeSlot | null) => void;
  setNote: (note: string) => void;
  getTotals: () => { estimatedTotalPrice: number; totalDurationMinutes: number };
  reset: () => void;
}

const initialDraft = () => ({
  salonId: null as number | null,
  selectedServices: [] as Service[],
  selectedStaffId: null as number | null,
  anyStaffRequested: false,
  selectedDate: tomorrowDateKey(),
  selectedSlot: null as TimeSlot | null,
  customerNote: "",
});

export const useBookingDraftStore = create<BookingDraftState>((set, get) => ({
  ...initialDraft(),

  setSalon: (salonId) => {
    if (get().salonId !== salonId) {
      set({ ...initialDraft(), salonId });
    }
  },

  toggleService: (service, staffRoster) => {
    const state = get();
    const exists = state.selectedServices.some((s) => s.id === service.id);
    const nextServices = exists
      ? state.selectedServices.filter((s) => s.id !== service.id)
      : [...state.selectedServices, service];

    let nextStaffId = state.selectedStaffId;
    let nextSlot = state.selectedSlot;

    if (nextStaffId !== null && staffRoster) {
      const currentStaff = staffRoster.find((sp) => sp.id === nextStaffId);
      const stillQualified =
        currentStaff !== undefined &&
        nextServices.every((svc) => currentStaff.service_ids.includes(svc.id));
      if (!stillQualified) {
        nextStaffId = null;
        nextSlot = null;
      }
    } else if (exists !== undefined) {
      nextSlot = null;
    }

    set({
      selectedServices: nextServices,
      selectedStaffId: nextStaffId,
      selectedSlot: nextSlot,
    });
  },

  selectStaff: (staff) => {
    set({
      selectedStaffId: staff.id,
      anyStaffRequested: false,
      selectedSlot: null,
    });
  },

  setAnyStaff: (any) => {
    set({
      anyStaffRequested: any,
      selectedStaffId: any ? null : get().selectedStaffId,
      selectedSlot: null,
    });
  },

  setDate: (selectedDate) => {
    set({ selectedDate, selectedSlot: null });
  },

  setSlot: (selectedSlot) => {
    set({ selectedSlot });
  },

  setNote: (customerNote) => {
    set({ customerNote });
  },

  getTotals: () => calculateBookingTotals(get().selectedServices),

  reset: () => {
    set(initialDraft());
  },
}));
