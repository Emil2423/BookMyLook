import { authApi } from "@/api/auth";
import { salonsApi } from "@/api/salons";
import { appointmentsApi } from "@/api/appointments";
import { staffApi } from "@/api/staff";
import { ownerApi } from "@/api/owner";
import { adminApi } from "@/api/admin";
import { resetMockDb } from "@/api/mock/db";
import { setMockSessionToken } from "@/api/mock/adapter";

describe("Baku mock API adapter", () => {
  beforeEach(() => {
    resetMockDb();
    setMockSessionToken(null);
  });

  it("authenticates demo accounts and filters approved salons by gender", async () => {
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    expect(auth.access).toBeTruthy();
    expect(auth.user?.role).toBe("CUSTOMER");
    setMockSessionToken(auth.access);

    const menSalons = await salonsApi.list({ gender_type: "MEN" });
    expect(menSalons.length).toBeGreaterThanOrEqual(1);
    expect(menSalons.every((s) => s.gender_type === "MEN" && s.status === "APPROVED")).toBe(true);
  });

  it("creates new bookings in PENDING status and enforces 409 slot lock", async () => {
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(auth.access);

    const salon = await salonsApi.getById(1);
    const service = salon.services![0];
    const staff = salon.staff![0];

    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const dateStr = tomorrow.toISOString().slice(0, 10);
    const slots = await salonsApi.getSlots(1, {
      date: dateStr,
      service_ids: [service.id],
      staff_id: staff.id,
    });
    const openSlot = slots.find((s) => s.available);
    expect(openSlot).toBeDefined();

    const created = await appointmentsApi.create({
      salon_id: 1,
      service_ids: [service.id],
      staff_id: staff.id,
      any_staff_requested: false,
      start_datetime: openSlot!.start_datetime,
      customer_note: "Fade clean please",
    });

    expect(created.status).toBe("PENDING");
    expect(created.confirmation_code).toMatch(/^BML-/);
    expect(created.payment?.status).toBe("UNPAID");

    await expect(
      appointmentsApi.create({
        salon_id: 1,
        service_ids: [service.id],
        staff_id: staff.id,
        any_staff_requested: false,
        start_datetime: openSlot!.start_datetime,
      }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("blocks customer cancel < 2h away while allowing Staff/Owner bypass", async () => {
    const customerAuth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(customerAuth.access);
    const myBookings = await appointmentsApi.list();
    const soonAppt = myBookings.find(
      (a) =>
        a.status === "CONFIRMED" &&
        new Date(a.start_datetime).getTime() - Date.now() < 2 * 60 * 60 * 1000 &&
        new Date(a.start_datetime).getTime() > Date.now(),
    );
    expect(soonAppt).toBeDefined();

    await expect(appointmentsApi.cancel(soonAppt!.id, "Running late")).rejects.toMatchObject({
      status: 400,
    });

    const staffAuth = await authApi.login({
      email: "staff@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(staffAuth.access);
    const cancelledByStaff = await appointmentsApi.cancel(soonAppt!.id, "Emergency closure");
    expect(cancelledByStaff.status).toBe("CANCELLED");
  });

  it("supports unlinked staff invite-code onboarding, owner confirmation, and admin rejection rules", async () => {
    const newStaffAuth = await authApi.register({
      full_name: "Kamran Stylist",
      email: "kamran@bookmylook.az",
      phone: "+994501112233",
      password: "Password123!",
      role: "STAFF",
    });
    expect(newStaffAuth.user?.staff_profile).toBeNull();
    setMockSessionToken(newStaffAuth.access);

    await expect(staffApi.joinSalon({ invite_code: "WRONG-CODE" })).rejects.toMatchObject({
      status: 404,
    });

    const joined = await staffApi.joinSalon({
      invite_code: "BML-NIZAMI-101",
      specialization: "Fade & Beard",
    });
    expect(joined.salon_id).toBe(1);

    const ownerAuth = await authApi.login({
      email: "owner@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(ownerAuth.access);
    const ownerAppts = await ownerApi.getAppointments(1);
    const pendingAppt = ownerAppts.find((a) => a.status === "PENDING");
    expect(pendingAppt).toBeDefined();

    const confirmed = await ownerApi.updateAppointmentStatus(1, pendingAppt!.id, {
      status: "CONFIRMED",
    });
    expect(confirmed.status).toBe("CONFIRMED");

    const adminAuth = await authApi.login({
      email: "admin@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(adminAuth.access);
    const pendingSalons = await adminApi.listSalons("PENDING");
    expect(pendingSalons.length).toBeGreaterThanOrEqual(1);

    await expect(
      adminApi.reviewSalon(pendingSalons[0].id, { status: "REJECTED", admin_note: "   " }),
    ).rejects.toMatchObject({ status: 400 });

    const reviewed = await adminApi.reviewSalon(pendingSalons[0].id, {
      status: "REJECTED",
      admin_note: "Registration certificate expired.",
    });
    expect(reviewed.status).toBe("REJECTED");

    const logs = await adminApi.getAuditLogs();
    expect(logs.some((l) => l.target_id === pendingSalons[0].id)).toBe(true);
  });
});
