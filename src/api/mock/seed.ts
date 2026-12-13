import type {
  Appointment,
  AppointmentServiceItem,
  AuditLog,
  DeviceToken,
  Favorite,
  FlaggedReview,
  NotificationItem,
  Payment,
  Review,
  ReviewPhoto,
  Salon,
  SalonOperatingHour,
  SalonPhoto,
  SalonReviewSummary,
  Service,
  ServiceCategory,
  StaffPortfolioPhoto,
  StaffProfile,
  StaffShift,
  StaffTimeOff,
  User,
} from "@/types/models";

export interface MockDbState {
  users: (User & { password: string })[];
  deviceTokens: DeviceToken[];
  salons: Salon[];
  operatingHours: SalonOperatingHour[];
  salonPhotos: SalonPhoto[];
  categories: ServiceCategory[];
  services: Service[];
  staffProfiles: StaffProfile[];
  staffPortfolioPhotos: StaffPortfolioPhoto[];
  staffShifts: StaffShift[];
  staffTimeOff: StaffTimeOff[];
  appointments: Appointment[];
  appointmentServices: AppointmentServiceItem[];
  payments: Payment[];
  reviews: Review[];
  reviewPhotos: ReviewPhoto[];
  salonReviewSummaries: SalonReviewSummary[];
  flaggedReviews: FlaggedReview[];
  favorites: Favorite[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  nextId: number;
}

function isoAtOffsetMinutes(minutesFromNow: number): string {
  return new Date(Date.now() + minutesFromNow * 60 * 1000).toISOString();
}

function isoDateAtHour(daysFromNow: number, hour: number, minute = 0): string {
  const d = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function buildSeedDb(): MockDbState {
  const nowIso = new Date().toISOString();
  const yesterdayStart = isoDateAtHour(-1, 14, 0);
  const yesterdayEnd = isoDateAtHour(-1, 14, 45);
  const twoDaysAgoStart = isoDateAtHour(-2, 11, 0);
  const twoDaysAgoEnd = isoDateAtHour(-2, 11, 30);
  const threeDaysAgoStart = isoDateAtHour(-3, 16, 0);
  const threeDaysAgoEnd = isoDateAtHour(-3, 16, 45);

  // Relative upcoming appointments: <2h (80 min), >2h (5 hours), and tomorrow (PENDING)
  const soonStart = isoAtOffsetMinutes(80);
  const soonEnd = isoAtOffsetMinutes(125);
  const laterTodayStart = isoAtOffsetMinutes(300);
  const laterTodayEnd = isoAtOffsetMinutes(330);
  const tomorrowPendingStart = isoDateAtHour(1, 11, 0);
  const tomorrowPendingEnd = isoDateAtHour(1, 11, 45);

  const users: (User & { password: string })[] = [
    {
      id: 1,
      full_name: "Aysel Mammadova",
      email: "customer@bookmylook.az",
      phone: "+994502101122",
      role: "CUSTOMER",
      is_active: true,
      created_at: nowIso,
      last_login: nowIso,
      password: "Password123!",
    },
    {
      id: 2,
      full_name: "Rashad Aliyev",
      email: "staff@bookmylook.az",
      phone: "+994503334455",
      role: "STAFF",
      is_active: true,
      created_at: nowIso,
      last_login: nowIso,
      password: "Password123!",
    },
    {
      id: 3,
      full_name: "Murad Hasanov",
      email: "owner@bookmylook.az",
      phone: "+994554445566",
      role: "OWNER",
      is_active: true,
      created_at: nowIso,
      last_login: nowIso,
      password: "Password123!",
    },
    {
      id: 4,
      full_name: "Nigar Safarova",
      email: "admin@bookmylook.az",
      phone: "+994517778899",
      role: "ADMIN",
      is_active: true,
      created_at: nowIso,
      last_login: nowIso,
      password: "Password123!",
    },
    {
      id: 5,
      full_name: "Lala Karimova",
      email: "lala.staff@bookmylook.az",
      phone: "+994508881212",
      role: "STAFF",
      is_active: true,
      created_at: nowIso,
      last_login: nowIso,
      password: "Password123!",
    },
    {
      id: 6,
      full_name: "Tural Valiyev",
      email: "tural.staff@bookmylook.az",
      phone: "+994559990101",
      role: "STAFF",
      is_active: true,
      created_at: nowIso,
      last_login: nowIso,
      password: "Password123!",
    },
  ];

  const categories: ServiceCategory[] = [
    { id: 1, name: "Haircut", description: "Precision men's and women's haircuts", is_active: true },
    { id: 2, name: "Beard Grooming", description: "Hot towel shave and beard sculpting", is_active: true },
    { id: 3, name: "Hair Coloring", description: "Balayage, gloss, and full color", is_active: true },
    { id: 4, name: "Facial & Spa", description: "Deep cleansing and relaxing skin care", is_active: true },
    { id: 5, name: "Manicure & Pedicure", description: "Nail grooming and gel polish", is_active: true },
    { id: 6, name: "Styling & Blowout", description: "Event styling and keratin blowout", is_active: true },
  ];

  const salons: Salon[] = [
    {
      id: 1,
      owner_id: 3,
      reviewed_by: 4,
      name: "Nizami Gentleman's Club",
      description: "Classic Baku barbershop offering precision fades, hot-towel shaves, and grooming.",
      gender_type: "MEN",
      address: "42 Nizami Street, Sabail",
      city: "Baku",
      latitude: 40.3777,
      longitude: 49.8519,
      phone: "+994124930101",
      email: "hello@nizamigent.az",
      tax_id: "1401122331",
      registration_certificate_url: "local://nizami-barber",
      cover_photo_url: "local://nizami-barber",
      status: "APPROVED",
      admin_note: null,
      reviewed_at: nowIso,
      avg_rating: 4.9,
      created_at: nowIso,
    },
    {
      id: 2,
      owner_id: 3,
      reviewed_by: 4,
      name: "Ganjlik Silk & Beauty Studio",
      description: "Dedicated women's hair, color, manicure, and facial lounge near Ganjlik Mall.",
      gender_type: "WOMEN",
      address: "18 Fatali Khan Khoyski Ave, Narimanov",
      city: "Baku",
      latitude: 40.4003,
      longitude: 49.8506,
      phone: "+994125640202",
      email: "care@silkbaku.az",
      tax_id: "1402233442",
      registration_certificate_url: "local://ganjlik-beauty",
      cover_photo_url: "local://ganjlik-beauty",
      status: "APPROVED",
      admin_note: null,
      reviewed_at: nowIso,
      avg_rating: 4.8,
      created_at: nowIso,
    },
    {
      id: 3,
      owner_id: 3,
      reviewed_by: 4,
      name: "Port Baku Atelier",
      description: "Modern unisex grooming & styling atelier overlooking the Caspian boulevard.",
      gender_type: "UNISEX",
      address: "153 Neftchilar Ave, Port Baku",
      city: "Baku",
      latitude: 40.3746,
      longitude: 49.8602,
      phone: "+994124040303",
      email: "concierge@portbakuatelier.az",
      tax_id: "1403344553",
      registration_certificate_url: "local://port-baku-atelier",
      cover_photo_url: "local://port-baku-atelier",
      status: "APPROVED",
      admin_note: null,
      reviewed_at: nowIso,
      avg_rating: 4.7,
      created_at: nowIso,
    },
    {
      id: 4,
      owner_id: 3,
      reviewed_by: 4,
      name: "Yasamal Urban Cuts",
      description: "Neighborhood unisex salon with quick fades, styling, and nail care.",
      gender_type: "UNISEX",
      address: "77 Sharifzade Street, Yasamal",
      city: "Baku",
      latitude: 40.3861,
      longitude: 49.8068,
      phone: "+994124320404",
      email: "book@yasamalcuts.az",
      tax_id: "1404455664",
      registration_certificate_url: "local://yasamal-cuts",
      cover_photo_url: "local://yasamal-cuts",
      status: "APPROVED",
      admin_note: null,
      reviewed_at: nowIso,
      avg_rating: 4.5,
      created_at: nowIso,
    },
    {
      id: 5,
      owner_id: 3,
      reviewed_by: null,
      name: "Icherisheher Heritage Spa",
      description: "Boutique grooming & facial sanctuary awaiting platform verification.",
      gender_type: "WOMEN",
      address: "12 Boyuk Qala Street, Old City",
      city: "Baku",
      latitude: 40.3661,
      longitude: 49.8372,
      phone: "+994124920505",
      email: "info@heritagespa.az",
      tax_id: "1405566775",
      registration_certificate_url: "local://heritage-spa",
      cover_photo_url: "local://heritage-spa",
      status: "PENDING",
      admin_note: null,
      reviewed_at: null,
      avg_rating: 0,
      created_at: nowIso,
    },
  ];

  const operatingHours: SalonOperatingHour[] = [];
  let hourId = 1;
  for (const salon of salons) {
    for (let day = 0; day < 7; day++) {
      operatingHours.push({
        id: hourId++,
        salon_id: salon.id,
        day_of_week: day,
        open_time: "09:00",
        close_time: day === 6 ? "18:00" : "21:00",
        is_closed: false,
      });
    }
  }

  const salonPhotos: SalonPhoto[] = [
    { id: 1, salon_id: 1, image_url: "local://nizami-barber", uploaded_at: nowIso },
    { id: 2, salon_id: 1, image_url: "local://login-editorial", uploaded_at: nowIso },
    { id: 3, salon_id: 2, image_url: "local://ganjlik-beauty", uploaded_at: nowIso },
    { id: 4, salon_id: 3, image_url: "local://port-baku-atelier", uploaded_at: nowIso },
  ];

  const services: Service[] = [
    {
      id: 1,
      salon_id: 1,
      category_id: 1,
      name: "Signature Fade & Style",
      description: "Tailored haircut with wash and matte finish",
      gender_applicability: "MEN",
      price: 25,
      duration_minutes: 30,
      is_active: true,
    },
    {
      id: 2,
      salon_id: 1,
      category_id: 2,
      name: "Royal Hot Towel Beard Trim",
      description: "Precision beard line-up with steam towel",
      gender_applicability: "MEN",
      price: 18,
      duration_minutes: 30,
      is_active: true,
    },
    {
      id: 3,
      salon_id: 2,
      category_id: 1,
      name: "Women's Layered Cut & Blowout",
      description: "Wash, cut, and silky volume blowout",
      gender_applicability: "WOMEN",
      price: 45,
      duration_minutes: 60,
      is_active: true,
    },
    {
      id: 4,
      salon_id: 2,
      category_id: 3,
      name: "Dimensional Balayage",
      description: "Natural sun-kissed tone with Olaplex care",
      gender_applicability: "WOMEN",
      price: 120,
      duration_minutes: 120,
      is_active: true,
    },
    {
      id: 5,
      salon_id: 2,
      category_id: 5,
      name: "Gel Manicure",
      description: "Cuticle care and long-wear gel color",
      gender_applicability: "WOMEN",
      price: 30,
      duration_minutes: 45,
      is_active: true,
    },
    {
      id: 6,
      salon_id: 3,
      category_id: 1,
      name: "Atelier Unisex Haircut",
      description: "Consultative cut tailored for any style",
      gender_applicability: "ALL",
      price: 40,
      duration_minutes: 45,
      is_active: true,
    },
    {
      id: 7,
      salon_id: 3,
      category_id: 4,
      name: "Hydrating Espresso Facial",
      description: "Express brightening & pore detox",
      gender_applicability: "ALL",
      price: 55,
      duration_minutes: 45,
      is_active: true,
    },
    {
      id: 8,
      salon_id: 4,
      category_id: 6,
      name: "Express Blowout & Styling",
      description: "Quick polish and styling",
      gender_applicability: "ALL",
      price: 22,
      duration_minutes: 30,
      is_active: true,
    },
  ];

  const staffProfiles: StaffProfile[] = [
    {
      id: 1,
      user_id: 2,
      salon_id: 1,
      salon_name: "Nizami Gentleman's Club",
      full_name: "Rashad Aliyev",
      email: "staff@bookmylook.az",
      phone: "+994503334455",
      specialization: "Master Barber & Beard Architect",
      bio: "8 years specializing in skin fades and classic straight-razor shaves.",
      avg_rating: 4.9,
      is_active: true,
      joined_at: "2026-01-15",
      service_ids: [1, 2],
    },
    {
      id: 2,
      user_id: 6,
      salon_id: 1,
      salon_name: "Nizami Gentleman's Club",
      full_name: "Tural Valiyev",
      email: "tural.staff@bookmylook.az",
      phone: "+994559990101",
      specialization: "Senior Barber",
      bio: "Precision scissor work and textured crops.",
      avg_rating: 4.7,
      is_active: true,
      joined_at: "2026-03-10",
      service_ids: [1],
    },
    {
      id: 3,
      user_id: 5,
      salon_id: 2,
      salon_name: "Ganjlik Silk & Beauty Studio",
      full_name: "Lala Karimova",
      email: "lala.staff@bookmylook.az",
      phone: "+994508881212",
      specialization: "Creative Colorist & Nail Artist",
      bio: "Expert in balayage, layered cuts, and gel manicure.",
      avg_rating: 4.85,
      is_active: true,
      joined_at: "2026-02-01",
      service_ids: [3, 4, 5],
    },
  ];

  const staffPortfolioPhotos: StaffPortfolioPhoto[] = [
    {
      id: 1,
      staff_id: 1,
      image_url: "local://nizami-barber",
      caption: "Low taper fade + sculpted beard",
    },
    {
      id: 2,
      staff_id: 3,
      image_url: "local://ganjlik-beauty",
      caption: "Caramel balayage & gloss finish",
    },
  ];

  const staffShifts: StaffShift[] = [];
  let shiftId = 1;
  for (const sp of staffProfiles) {
    for (let day = 0; day < 7; day++) {
      staffShifts.push({
        id: shiftId++,
        staff_id: sp.id,
        day_of_week: day,
        start_time: "09:00",
        end_time: "19:00",
      });
    }
  }

  const staffTimeOff: StaffTimeOff[] = [
    {
      id: 1,
      staff_id: 1,
      start_datetime: isoDateAtHour(2, 13, 0),
      end_datetime: isoDateAtHour(2, 14, 0),
      type: "LUNCH",
      reason: "Daily lunch break",
    },
  ];

  const appointmentServices: AppointmentServiceItem[] = [
    { id: 1, appointment_id: 1, service_id: 1, service_name: "Signature Fade & Style", price_at_booking: 25, duration_at_booking: 30 },
    { id: 2, appointment_id: 2, service_id: 1, service_name: "Signature Fade & Style", price_at_booking: 25, duration_at_booking: 30 },
    { id: 3, appointment_id: 3, service_id: 1, service_name: "Signature Fade & Style", price_at_booking: 25, duration_at_booking: 30 },
    { id: 4, appointment_id: 3, service_id: 2, service_name: "Royal Hot Towel Beard Trim", price_at_booking: 18, duration_at_booking: 30 },
    { id: 5, appointment_id: 4, service_id: 3, service_name: "Women's Layered Cut & Blowout", price_at_booking: 45, duration_at_booking: 60 },
    { id: 6, appointment_id: 5, service_id: 1, service_name: "Signature Fade & Style", price_at_booking: 25, duration_at_booking: 30 },
    { id: 7, appointment_id: 6, service_id: 2, service_name: "Royal Hot Towel Beard Trim", price_at_booking: 18, duration_at_booking: 30 },
  ];

  const payments: Payment[] = [
    { id: 1, appointment_id: 1, amount: 25, method: null, status: "UNPAID", paid_at: null },
    { id: 2, appointment_id: 2, amount: 25, method: null, status: "UNPAID", paid_at: null },
    { id: 3, appointment_id: 3, amount: 43, method: null, status: "UNPAID", paid_at: null },
    { id: 4, appointment_id: 4, amount: 45, method: "CASH", status: "PAID", paid_at: yesterdayEnd },
    { id: 5, appointment_id: 5, amount: 25, method: "CARD_AT_POS", status: "PAID", paid_at: twoDaysAgoEnd },
    { id: 6, appointment_id: 6, amount: 18, method: null, status: "UNPAID", paid_at: null },
  ];

  const appointments: Appointment[] = [
    {
      id: 1,
      customer_id: 1,
      customer_name: "Aysel Mammadova",
      customer_phone: "+994502101122",
      salon_id: 1,
      salon_name: "Nizami Gentleman's Club",
      salon_address: "42 Nizami Street, Sabail",
      staff_id: 1,
      staff_name: "Rashad Aliyev",
      confirmation_code: "BML-1001",
      start_datetime: soonStart,
      end_datetime: soonEnd,
      status: "CONFIRMED",
      any_staff_requested: false,
      total_duration_minutes: 30,
      estimated_total_price: 25,
      customer_note: "Mid fade on the sides",
      cancellation_reason: null,
      cancelled_at: null,
      created_at: nowIso,
      updated_at: nowIso,
      services: [appointmentServices[0]],
      payment: payments[0],
      has_review: false,
    },
    {
      id: 2,
      customer_id: 1,
      customer_name: "Aysel Mammadova",
      customer_phone: "+994502101122",
      salon_id: 1,
      salon_name: "Nizami Gentleman's Club",
      salon_address: "42 Nizami Street, Sabail",
      staff_id: 1,
      staff_name: "Rashad Aliyev",
      confirmation_code: "BML-1002",
      start_datetime: laterTodayStart,
      end_datetime: laterTodayEnd,
      status: "CONFIRMED",
      any_staff_requested: false,
      total_duration_minutes: 30,
      estimated_total_price: 25,
      customer_note: null,
      cancellation_reason: null,
      cancelled_at: null,
      created_at: nowIso,
      updated_at: nowIso,
      services: [appointmentServices[1]],
      payment: payments[1],
      has_review: false,
    },
    {
      id: 3,
      customer_id: 1,
      customer_name: "Aysel Mammadova",
      customer_phone: "+994502101122",
      salon_id: 1,
      salon_name: "Nizami Gentleman's Club",
      salon_address: "42 Nizami Street, Sabail",
      staff_id: 1,
      staff_name: "Rashad Aliyev",
      confirmation_code: "BML-1003",
      start_datetime: tomorrowPendingStart,
      end_datetime: tomorrowPendingEnd,
      status: "PENDING",
      any_staff_requested: true,
      total_duration_minutes: 60,
      estimated_total_price: 43,
      customer_note: "Gift booking for brother",
      cancellation_reason: null,
      cancelled_at: null,
      created_at: nowIso,
      updated_at: nowIso,
      services: [appointmentServices[2], appointmentServices[3]],
      payment: payments[2],
      has_review: false,
    },
    {
      id: 4,
      customer_id: 1,
      customer_name: "Aysel Mammadova",
      customer_phone: "+994502101122",
      salon_id: 2,
      salon_name: "Ganjlik Silk & Beauty Studio",
      salon_address: "18 Fatali Khan Khoyski Ave, Narimanov",
      staff_id: 3,
      staff_name: "Lala Karimova",
      confirmation_code: "BML-1004",
      start_datetime: yesterdayStart,
      end_datetime: yesterdayEnd,
      status: "COMPLETED",
      any_staff_requested: false,
      total_duration_minutes: 60,
      estimated_total_price: 45,
      customer_note: "Soft layers",
      cancellation_reason: null,
      cancelled_at: null,
      created_at: yesterdayStart,
      updated_at: yesterdayEnd,
      services: [appointmentServices[4]],
      payment: payments[3],
      has_review: false,
    },
    {
      id: 5,
      customer_id: 1,
      customer_name: "Aysel Mammadova",
      customer_phone: "+994502101122",
      salon_id: 1,
      salon_name: "Nizami Gentleman's Club",
      salon_address: "42 Nizami Street, Sabail",
      staff_id: 1,
      staff_name: "Rashad Aliyev",
      confirmation_code: "BML-1005",
      start_datetime: twoDaysAgoStart,
      end_datetime: twoDaysAgoEnd,
      status: "COMPLETED",
      any_staff_requested: false,
      total_duration_minutes: 30,
      estimated_total_price: 25,
      customer_note: null,
      cancellation_reason: null,
      cancelled_at: null,
      created_at: twoDaysAgoStart,
      updated_at: twoDaysAgoEnd,
      services: [appointmentServices[5]],
      payment: payments[4],
      has_review: true,
    },
    {
      id: 6,
      customer_id: 1,
      customer_name: "Aysel Mammadova",
      customer_phone: "+994502101122",
      salon_id: 1,
      salon_name: "Nizami Gentleman's Club",
      salon_address: "42 Nizami Street, Sabail",
      staff_id: 1,
      staff_name: "Rashad Aliyev",
      confirmation_code: "BML-1006",
      start_datetime: threeDaysAgoStart,
      end_datetime: threeDaysAgoEnd,
      status: "CANCELLED",
      any_staff_requested: false,
      total_duration_minutes: 30,
      estimated_total_price: 18,
      customer_note: null,
      cancellation_reason: "Schedule conflict",
      cancelled_at: threeDaysAgoStart,
      created_at: threeDaysAgoStart,
      updated_at: threeDaysAgoStart,
      services: [appointmentServices[6]],
      payment: payments[5],
      has_review: false,
    },
  ];

  const reviewPhotos: ReviewPhoto[] = [
    { id: 1, review_id: 1, image_url: "local://nizami-barber" },
  ];

  const reviews: Review[] = [
    {
      id: 1,
      appointment_id: 5,
      customer_id: 1,
      customer_name: "Aysel Mammadova",
      salon_id: 1,
      staff_id: 1,
      staff_name: "Rashad Aliyev",
      rating: 5,
      comment: "Spotless studio, punctual service, and sharp fade!",
      created_at: twoDaysAgoEnd,
      photos: reviewPhotos,
    },
  ];

  const salonReviewSummaries: SalonReviewSummary[] = [
    {
      salon_id: 1,
      summary_text:
        "Clients consistently praise the clean workspace, punctual barbers, and precision fades.",
      top_positives: ["Clean workspace", "Zero wait times", "Precision fades"],
      top_complaints: [],
      positive_percent: 100,
      review_count: 1,
      updated_at: nowIso,
    },
  ];

  const flaggedReviews: FlaggedReview[] = [
    {
      review_id: 901,
      rating: 1,
      comment: "Visit promo-cuts.example for cheap coupons",
      salon_id: 1,
      salon_name: "Nizami Gentleman's Club",
      created_at: yesterdayEnd,
      sentiment: "negative",
      is_toxic: false,
      is_spam: true,
      rating_mismatch: false,
      is_flagged: true,
      reason: "Promotional spam link unrelated to salon experience.",
      moderation_status: "PENDING_REVIEW",
      moderated_at: null,
      analyzed_at: nowIso,
    },
  ];

  const favorites: Favorite[] = [
    { customer_id: 1, salon_id: 1, created_at: nowIso },
    { customer_id: 1, salon_id: 2, created_at: nowIso },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 1,
      user_id: 1,
      appointment_id: 2,
      type: "BOOKING_CONFIRMED",
      title: "Booking Confirmed",
      body: "Your appointment BML-1002 at Nizami Gentleman's Club is confirmed.",
      is_read: false,
      sent_at: nowIso,
    },
    {
      id: 2,
      user_id: 2,
      appointment_id: 3,
      type: "REMINDER",
      title: "New Pending Request",
      body: "Aysel Mammadova requested BML-1003 tomorrow. Please confirm or decline.",
      is_read: false,
      sent_at: nowIso,
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 1,
      actor_id: 4,
      actor_name: "Nigar Safarova",
      action: "SALON_APPROVED",
      target_type: "SALON",
      target_id: 1,
      details: { name: "Nizami Gentleman's Club" },
      created_at: nowIso,
    },
  ];

  return {
    users,
    deviceTokens: [],
    salons,
    operatingHours,
    salonPhotos,
    categories,
    services,
    staffProfiles,
    staffPortfolioPhotos,
    staffShifts,
    staffTimeOff,
    appointments,
    appointmentServices,
    payments,
    reviews,
    reviewPhotos,
    salonReviewSummaries,
    flaggedReviews,
    favorites,
    notifications,
    auditLogs,
    nextId: 100,
  };
}
