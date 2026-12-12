import axios from "axios";
import { normalizeApiError } from "@/api/errors";
import {
  extractSlotTimeHHmm,
  normalizeAppointment,
  normalizeAuditLog,
  normalizeFavorite,
  normalizeMediaUrl,
  normalizeOwnerAnalytics,
  normalizePayment,
  normalizeReview,
  normalizeSalon,
  normalizeSlot,
} from "@/api/normalizers";

describe("BookMyLookApi wire normalizers", () => {
  it("normalizes relative Django /media/ URLs against API origin and leaves absolute/local URIs intact", () => {
    expect(normalizeMediaUrl("/media/salons/cover.jpg")).toBe(
      "http://localhost:8000/media/salons/cover.jpg",
    );
    expect(normalizeMediaUrl("media/reviews/1.png")).toBe(
      "http://localhost:8000/media/reviews/1.png",
    );
    expect(normalizeMediaUrl("https://images.bookmylook.az/salons/caspian.jpg")).toBe(
      "https://images.bookmylook.az/salons/caspian.jpg",
    );
    expect(normalizeMediaUrl("local://nizami-barber")).toBe("local://nizami-barber");
    expect(normalizeMediaUrl("   ")).toBeNull();
    expect(normalizeMediaUrl(null)).toBeNull();
  });

  it("extracts Baku HH:mm and normalizes BookMyLookApi SlotSerializer items", () => {
    expect(extractSlotTimeHHmm("2026-12-13T09:30:00+04:00")).toBe("09:30");
    expect(extractSlotTimeHHmm("2026-12-13T05:30:00Z")).toBe("09:30");

    const openSlot = normalizeSlot({
      start_datetime: "2026-12-13T09:30:00+04:00",
      end_datetime: "2026-12-13T10:15:00+04:00",
      available_staff_ids: [4, 7],
    });
    expect(openSlot).toEqual({
      start_datetime: "2026-12-13T09:30:00+04:00",
      end_datetime: "2026-12-13T10:15:00+04:00",
      start_time: "09:30",
      end_time: "10:15",
      available_staff_ids: [4, 7],
      available: true,
    });

    const emptySlot = normalizeSlot({
      start_datetime: "2026-12-13T12:00:00+04:00",
      end_datetime: "2026-12-13T12:30:00+04:00",
      available_staff_ids: [],
    });
    expect(emptySlot.available).toBe(false);
  });

  it("maps SalonListSerializer, SalonDetailSerializer (staff_profiles, HH:mm:ss), and AdminSalonSerializer (reviewed_by_id)", () => {
    const listSalon = normalizeSalon({
      id: 1,
      name: "Caspian Blade",
      gender_type: "MEN",
      address: "Nizami St 45",
      city: "Baku",
      latitude: "40.371200",
      longitude: "49.836400",
      phone: "+994124901101",
      email: "caspian@bookmylook.az",
      cover_photo_url: "/media/salons/caspian.jpg",
      status: "APPROVED",
      avg_rating: "4.90",
      distance_km: null,
      created_at: "2026-12-01T10:00:00+04:00",
    });
    expect(listSalon.distance_km).toBeUndefined();
    expect(listSalon.cover_photo_url).toBe("http://localhost:8000/media/salons/caspian.jpg");

    const detailSalon = normalizeSalon({
      id: 2,
      name: "Nargiz Beauty",
      gender_type: "WOMEN",
      address: "28 May St 18",
      city: "Baku",
      latitude: "40.379800",
      longitude: "49.848700",
      phone: "+994124901102",
      email: "nargiz@bookmylook.az",
      cover_photo_url: "/media/salons/nargiz.jpg",
      status: "APPROVED",
      avg_rating: "4.85",
      created_at: "2026-12-01T10:00:00+04:00",
      operating_hours: [
        {
          id: 10,
          day_of_week: 0,
          open_time: "09:00:00",
          close_time: "20:30:00",
          is_closed: false,
        },
        {
          id: 11,
          day_of_week: 6,
          open_time: null,
          close_time: null,
          is_closed: true,
        },
      ],
      services: [
        {
          id: 5,
          category_id: 1,
          category_name: "Hair",
          name: "Blowout",
          description: "",
          gender_applicability: "WOMEN",
          price: "40.00",
          duration_minutes: 45,
          is_active: true,
        },
        {
          id: 6,
          category_id: 2,
          name: "Color",
          description: "",
          gender_applicability: "WOMEN",
          price: "120.00",
          duration_minutes: 90,
          is_active: true,
        },
      ],
      staff_profiles: [
        {
          id: 9,
          user_id: 20,
          full_name: "Leyla Rustamova",
          specialization: "Colorist",
          bio: "",
          avg_rating: "4.95",
          joined_at: "2026-01-10T00:00:00Z",
          service_ids: [5, 6],
          portfolio_photos: [{ id: 30, image_url: "/media/portfolio/p1.jpg", caption: "Gloss" }],
        },
      ],
    });
    expect(detailSalon.operating_hours?.[0]).toMatchObject({
      salon_id: 2,
      open_time: "09:00",
      close_time: "20:30",
    });
    expect(detailSalon.operating_hours?.[1].is_closed).toBe(true);
    expect(detailSalon.min_price).toBe(40);
    expect(detailSalon.staff?.[0]).toMatchObject({
      id: 9,
      salon_id: 2,
      is_active: true,
      full_name: "Leyla Rustamova",
    });
    expect(detailSalon.staff?.[0].portfolio_photos?.[0]).toEqual({
      id: 30,
      staff_id: 9,
      image_url: "http://localhost:8000/media/portfolio/p1.jpg",
      caption: "Gloss",
    });

    const adminSalon = normalizeSalon({
      id: 3,
      owner_id: 2,
      owner_email: "owner@bookmylook.az",
      reviewed_by_id: 99,
      name: "Pending Spa",
      gender_type: "UNISEX",
      address: "Old City",
      city: "Baku",
      phone: "+994501112233",
      email: "spa@bookmylook.az",
      tax_id: "BML-TAX-1",
      registration_certificate_url: "/media/certs/spa.pdf",
      status: "APPROVED",
      avg_rating: "0.00",
      created_at: "2026-12-01T10:00:00Z",
    });
    expect(adminSalon.reviewed_by).toBe(99);
    expect(adminSalon.owner_email).toBe("owner@bookmylook.az");
    expect(adminSalon.registration_certificate_url).toBe(
      "http://localhost:8000/media/certs/spa.pdf",
    );
  });

  it("maps flat AppointmentSerializer and nested VoucherSerializer payloads identically", () => {
    const flat = normalizeAppointment({
      id: 12,
      confirmation_code: "BML-9012",
      customer_id: 5,
      customer_name: "Aysel Mammadova",
      customer_phone: "+994501112233",
      salon_id: 1,
      salon_name: "Caspian Blade Barbershop",
      staff_id: 3,
      staff_name: "Rashad Aliyev",
      start_datetime: "2026-12-13T11:00:00+04:00",
      end_datetime: "2026-12-13T11:30:00+04:00",
      status: "CONFIRMED",
      any_staff_requested: false,
      total_duration_minutes: 30,
      estimated_total_price: "25.00",
      customer_note: "",
      cancellation_reason: "",
      cancelled_at: null,
      created_at: "2026-12-12T10:00:00+04:00",
      updated_at: "2026-12-12T10:00:00+04:00",
      appointment_services: [
        {
          id: 41,
          service_id: 1,
          service_name: "Signature Fade & Cut",
          price_at_booking: "25.00",
          duration_at_booking: 30,
        },
      ],
      payment: null,
    });
    expect(flat.id).toBe(12);
    expect(flat.services).toHaveLength(1);
    expect(flat.services[0].appointment_id).toBe(12);
    expect(flat.payment).toBeUndefined();

    const voucher = normalizeAppointment({
      appointment_id: 12,
      confirmation_code: "BML-9012",
      status: "CONFIRMED",
      any_staff_requested: false,
      start_datetime: "2026-12-13T11:00:00+04:00",
      end_datetime: "2026-12-13T11:30:00+04:00",
      total_duration_minutes: 30,
      estimated_total_price: "25.00",
      customer_note: "Keep top long",
      customer: { id: 5, full_name: "Aysel Mammadova", phone: "+994501112233" },
      salon: {
        id: 1,
        name: "Caspian Blade Barbershop",
        address: "Nizami St 45",
        city: "Baku",
        phone: "+994124901101",
      },
      staff: { id: 3, full_name: "Rashad Aliyev", specialization: "Barber" },
      appointment_services: [
        {
          id: 41,
          service_id: 1,
          service_name: "Signature Fade & Cut",
          price_at_booking: "25.00",
          duration_at_booking: 30,
        },
      ],
      payment: {
        id: 88,
        amount: "25.00",
        method: "CASH",
        status: "UNPAID",
        paid_at: null,
      },
    });
    expect(voucher).toMatchObject({
      id: 12,
      confirmation_code: "BML-9012",
      customer_id: 5,
      customer_name: "Aysel Mammadova",
      salon_id: 1,
      salon_name: "Caspian Blade Barbershop",
      salon_address: "Nizami St 45",
      staff_id: 3,
      staff_name: "Rashad Aliyev",
      payment: {
        id: 88,
        appointment_id: 12,
        method: "CASH",
        status: "UNPAID",
      },
    });
    expect(voucher.services[0].service_name).toBe("Signature Fade & Cut");
  });

  it("maps InSalonPaymentDetailSerializer, SalonAnalyticsSerializer, Favorites, Reviews, AuditLogs, and DRF errors", () => {
    const payment = normalizePayment({
      id: 77,
      appointment_id: 12,
      amount: "25.00",
      method: "CARD_AT_POS",
      status: "PAID",
      paid_at: "2026-12-13T11:35:00+04:00",
    });
    expect(payment.status).toBe("PAID");
    expect(payment.method).toBe("CARD_AT_POS");
    expect(payment.appointment_id).toBe(12);

    const analytics = normalizeOwnerAnalytics({
      period: "daily",
      total_revenue: "145.00",
      revenue_series: [{ period: "2026-12-10", revenue: "145.00", appointment_count: 3 }],
      volume_by_status: {
        PENDING: 2,
        CONFIRMED: 4,
        IN_PROGRESS: 1,
        COMPLETED: 3,
        CANCELLED: 1,
        NO_SHOW: 0,
      },
      peak_hours: [
        { hour: 9, appointment_count: 2 },
        { hour: 14, appointment_count: 5 },
      ],
      top_staff: [
        {
          staff_id: 3,
          full_name: "Rashad Aliyev",
          appointment_count: 5,
          completed_count: 3,
          revenue: "145.00",
        },
      ],
    });
    expect(analytics.total_appointments).toBe(11);
    expect(analytics.status_breakdown.COMPLETED).toBe(3);
    expect(analytics.revenue_series).toEqual([
      { label: "2026-12-10", revenue: "145.00", appointments: 3 },
    ]);
    expect(analytics.peak_hours).toEqual([
      { hour: "09:00", count: 2 },
      { hour: "14:00", count: 5 },
    ]);
    expect(analytics.top_staff[0].avg_rating).toBeUndefined();

    const fav = normalizeFavorite({
      id: 4,
      salon_id: 1,
      salon: { id: 1, name: "Caspian", gender_type: "MEN", address: "Nizami", city: "Baku", phone: "1", email: "a@b.az", status: "APPROVED", avg_rating: "4.9", created_at: "" },
      created_at: "2026-12-01T10:00:00Z",
    });
    expect(fav.salon?.is_favorite).toBe(true);

    const rev = normalizeReview({
      id: 10,
      appointment_id: 12,
      customer_id: 5,
      customer_name: "Aysel",
      salon_id: 1,
      staff_id: null,
      staff_name: null,
      rating: 5,
      comment: "Great",
      photos: [{ id: 1, image_url: "/media/reviews/p.jpg" }],
      created_at: "2026-12-10T12:00:00Z",
    });
    expect(rev.photos[0].image_url).toBe("http://localhost:8000/media/reviews/p.jpg");

    const log = normalizeAuditLog({
      id: 5,
      actor_id: 4,
      actor_email: "admin@bookmylook.az",
      action: "SALON_APPROVED",
      target_type: "SALON",
      target_id: 1,
      details: { note: "ok" },
      created_at: "2026-12-10T12:00:00Z",
    });
    expect(log.actor_name).toBe("admin@bookmylook.az");

    const listErr = new axios.AxiosError("Bad", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 400,
      statusText: "Bad Request",
      headers: {},
      config: {} as never,
      data: ["Slot cannot be in the past."],
    });
    expect(normalizeApiError(listErr)).toEqual({
      status: 400,
      message: "Slot cannot be in the past.",
      fieldErrors: { non_field_errors: ["Slot cannot be in the past."] },
    });
  });
});
