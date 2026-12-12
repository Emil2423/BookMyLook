import { authApi } from "@/api/auth";
import { salonsApi } from "@/api/salons";
import { appointmentsApi } from "@/api/appointments";
import { staffApi } from "@/api/staff";
import { ownerApi } from "@/api/owner";
import { adminApi } from "@/api/admin";
import { getMockDb, resetMockDb } from "@/api/mock/db";
import { setMockSessionToken } from "@/api/mock/adapter";
import { toDateKey } from "@/utils/format";

describe("Baku mock API adapter", () => {
  beforeEach(() => {
    resetMockDb();
    setMockSessionToken(null);
  });

  it("authenticates demo accounts without staff_profile and filters approved salons by gender", async () => {
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    expect(auth.access).toBeTruthy();
    expect(auth.user?.role).toBe("CUSTOMER");
    expect(auth.user?.staff_profile).toBeUndefined();
    setMockSessionToken(auth.access);

    const menSalons = await salonsApi.list({ gender_type: "MEN" });
    expect(menSalons.length).toBeGreaterThanOrEqual(1);
    expect(menSalons.every((s) => s.gender_type === "MEN" && s.status === "APPROVED")).toBe(true);
    expect(menSalons.every((s) => s.distance_km === undefined)).toBe(true);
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
    const dateStr = toDateKey(tomorrow);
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
    expect(created.services.length).toBe(1);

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

  it("blocks customer cancel < 2h away and enforces BookMyLookApi staff transitions", async () => {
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

    // BookMyLookApi disallows CONFIRMED -> CANCELLED via /staff/appointments/<id>/status/
    await expect(
      staffApi.updateAppointmentStatus(soonAppt!.id, { status: "CANCELLED" }),
    ).rejects.toMatchObject({ status: 400 });

    const cancelledByStaff = await appointmentsApi.cancel(soonAppt!.id, "Emergency closure");
    expect(cancelledByStaff.status).toBe("CANCELLED");
  });

  it("enforces CUSTOMER/OWNER-only registration, owner staff provisioning, confirmation, and admin rejection rules", async () => {
    await expect(
      authApi.register({
        full_name: "Blocked Stylist",
        email: "blocked.stylist@bookmylook.az",
        phone: "+994501112233",
        password: "Password123!",
        role: "STAFF",
      }),
    ).rejects.toMatchObject({ status: 400 });

    const ownerAuth = await authApi.login({
      email: "owner@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(ownerAuth.access);

    // Owner self-links as stylist to access schedule and manage appointments
    const linkedOwner = await ownerApi.addStaff(1, {
      email: "owner@bookmylook.az",
      specialization: "Lead Director",
      service_ids: [1],
    });
    expect(linkedOwner.user_id).toBe(3);

    // Owner creates a brand-new staff user
    const createdStaff = await ownerApi.addStaff(1, {
      email: "kamran@bookmylook.az",
      full_name: "Kamran Stylist",
      phone: "+994509991122",
      password: "Password123!",
      specialization: "Fade & Beard",
      service_ids: [1],
    });
    expect(createdStaff.email).toBe("kamran@bookmylook.az");

    const db = getMockDb();
    const pendingAppt = db.appointments.find((a) => a.salon_id === 1 && a.status === "PENDING")!;
    pendingAppt.staff_id = linkedOwner.id;

    const ownerSchedule = await staffApi.getSchedule();
    expect(ownerSchedule.some((a) => a.id === pendingAppt.id)).toBe(true);

    const confirmed = await ownerApi.updateAppointmentStatus(pendingAppt.id, {
      status: "CONFIRMED",
    });
    expect(confirmed.status).toBe("CONFIRMED");

    const settled = await ownerApi.settleAppointmentPayment(pendingAppt.id, "CASH");
    expect(settled.status).toBe("PAID");
    expect(settled.method).toBe("CASH");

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
    expect(logs.some((l) => l.target_id === pendingSalons[0].id && Boolean(l.actor_name))).toBe(true);
  });

  it("excludes past slots today, treats staff_id=null as any-staff, reassigns on reschedule, and enforces 403 when suspended", async () => {
    const db = getMockDb();

    const custAuth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(custAuth.access);

    // Past slots today must not be emitted
    const todayStr = toDateKey(new Date());
    const todaySlots = await salonsApi.getSlots(1, { date: todayStr, service_ids: [1], staff_id: 1 });
    for (const slot of todaySlots) {
      expect(new Date(slot.start_datetime).getTime()).toBeGreaterThan(Date.now() - 1000);
    }

    // staff_id: null assigns any available qualified stylist (BookMyLookApi AppointmentCreateSerializer)
    const futureDay = toDateKey(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000));
    const futureSlots = await salonsApi.getSlots(1, { date: futureDay, service_ids: [1] });
    const targetSlot = futureSlots.find((s) => s.available)!;

    const anyAppt = await appointmentsApi.create({
      salon_id: 1,
      service_ids: [1],
      staff_id: null,
      start_datetime: targetSlot.start_datetime,
    });
    expect(anyAppt.any_staff_requested).toBe(true);
    expect(anyAppt.staff_id).toBe(1);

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

    await expect(ownerApi.updateService(1, 1, { price: 30 })).rejects.toMatchObject({ status: 403 });
    await expect(
      ownerApi.updateAppointmentStatus(1, { status: "IN_PROGRESS" }),
    ).rejects.toMatchObject({ status: 403 });
  });
});
