import { useBookingDraftStore } from "@/store/bookingDraftStore";
import type { Service, StaffProfile, TimeSlot } from "@/types/models";

const serviceHaircut: Service = {
  id: 1,
  salon_id: 1,
  category_id: 1,
  name: "Signature Fade & Style",
  description: null,
  gender_applicability: "MEN",
  price: "25.00",
  duration_minutes: 30,
  is_active: true,
};

const serviceBeard: Service = {
  id: 2,
  salon_id: 1,
  category_id: 2,
  name: "Royal Hot Towel Beard Trim",
  description: null,
  gender_applicability: "MEN",
  price: 18,
  duration_minutes: 30,
  is_active: true,
};

const staffOnlyHaircut: StaffProfile = {
  id: 2,
  user_id: 6,
  salon_id: 1,
  full_name: "Tural Valiyev",
  specialization: "Barber",
  bio: null,
  avg_rating: 4.7,
  is_active: true,
  joined_at: "2026-01-01",
  service_ids: [1],
};

const sampleSlot: TimeSlot = {
  start_datetime: "2026-12-15T10:00:00.000Z",
  end_datetime: "2026-12-15T10:30:00.000Z",
  start_time: "10:00",
  end_time: "10:30",
  available_staff_ids: [2],
  available: true,
};

describe("useBookingDraftStore", () => {
  beforeEach(() => {
    useBookingDraftStore.getState().reset();
  });

  it("computes live estimated totals across DRF string and numeric prices", () => {
    const store = useBookingDraftStore.getState();
    store.setSalon(1);
    store.toggleService(serviceHaircut);
    store.toggleService(serviceBeard);

    expect(useBookingDraftStore.getState().getTotals()).toEqual({
      estimatedTotalPrice: 43,
      totalDurationMinutes: 60,
    });
  });

  it("resets previous draft when switching salonId", () => {
    const store = useBookingDraftStore.getState();
    store.setSalon(1);
    store.toggleService(serviceHaircut);
    store.selectStaff(staffOnlyHaircut);
    store.setSlot(sampleSlot);

    store.setSalon(2);
    const next = useBookingDraftStore.getState();
    expect(next.salonId).toBe(2);
    expect(next.selectedServices).toHaveLength(0);
    expect(next.selectedStaffId).toBeNull();
    expect(next.selectedSlot).toBeNull();
  });

  it("clears selectedStaffId and selectedSlot if toggled service disqualifies current stylist", () => {
    const store = useBookingDraftStore.getState();
    store.setSalon(1);
    store.toggleService(serviceHaircut);
    store.selectStaff(staffOnlyHaircut);
    store.setSlot(sampleSlot);

    expect(useBookingDraftStore.getState().selectedStaffId).toBe(2);

    // Adding beard service that Tural (service_ids: [1]) cannot perform clears selection
    store.toggleService(serviceBeard, [staffOnlyHaircut]);
    const updated = useBookingDraftStore.getState();
    expect(updated.selectedStaffId).toBeNull();
    expect(updated.selectedSlot).toBeNull();
  });

  it("toggles Any Available Specialist cleanly", () => {
    const store = useBookingDraftStore.getState();
    store.setSalon(1);
    store.selectStaff(staffOnlyHaircut);
    store.setAnyStaff(true);

    expect(useBookingDraftStore.getState().anyStaffRequested).toBe(true);
    expect(useBookingDraftStore.getState().selectedStaffId).toBeNull();
  });
});
