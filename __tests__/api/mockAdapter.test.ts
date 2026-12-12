import { authApi } from "@/api/auth";
import { salonsApi } from "@/api/salons";
import { appointmentsApi } from "@/api/appointments";
import { staffApi } from "@/api/staff";
import { ownerApi } from "@/api/owner";
import { adminApi } from "@/api/admin";
import { getMockDb, resetMockDb } from "@/api/mock/db";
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

  it("excludes past slots today, rejects missing staff_id when !anyStaff, reassigns any-staff reschedules, and enforces 403 across suspended owner mutations", async () => {
    const db = getMockDb();

    const custAuth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(custAuth.access);

    // Past slots today must not be emitted
    const todayStr = new Date().toISOString().slice(0, 10);
    const todaySlots = await salonsApi.getSlots(1, { date: todayStr, service_ids: [1], staff_id: 1 });
    for (const slot of todaySlots) {
      expect(new Date(slot.start_datetime).getTime()).toBeGreaterThan(Date.now() - 1000);
    }

    // Missing staff_id when any_staff_requested=false -> 400
    const futureDay = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const futureSlots = await salonsApi.getSlots(1, { date: futureDay, service_ids: [1] });
    const targetSlot = futureSlots.find((s) => s.available)!;

    await expect(
      appointmentsApi.create({
        salon_id: 1,
        service_ids: [1],
        staff_id: null,
        any_staff_requested: false,
        start_datetime: targetSlot.start_datetime,
      }),
    ).rejects.toMatchObject({ status: 400 });

    // Reschedule an any_staff_requested booking when staff #1 is already booked at target time -> assigns staff #2
    const anyAppt = await appointmentsApi.create({
      salon_id: 1,
      service_ids: [1],
      staff_id: null,
      any_staff_requested: true,
      start_datetime: targetSlot.start_datetime,
    });
    const nextSlot = futureSlots.find(
      (s) => s.available && s.start_datetime !== targetSlot.start_datetime,
    )!;
    // Occupy staff #1 on nextSlot
    db.appointments.push({
      ...anyAppt,
      id: 9999,
      staff_id: 1,
      start_datetime: nextSlot.start_datetime,
      end_datetime: nextSlot.end_datetime,
    });
    const rescheduled = await appointmentsApi.reschedule(anyAppt.id, {
      start_datetime: nextSlot.start_datetime,
      staff_id: null,
      any_staff_requested: true,
    });
    expect(rescheduled.staff_id).toBe(2);

    // Suspended salon rejects owner mutations across endpoints
    const ownerAuth = await authApi.login({
      email: "owner@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(ownerAuth.access);
    db.salons[0].status = "SUSPENDED";

    await expect(ownerApi.rotateInviteCode(1)).rejects.toMatchObject({ status: 403 });
    await expect(ownerApi.updateService(1, 1, { price: 30 })).rejects.toMatchObject({ status: 403 });
    await expect(ownerApi.updateAppointmentStatus(1, 1, { status: "CANCELLED" })).rejects.toMatchObject({
      status: 403,
    });
  });
});
