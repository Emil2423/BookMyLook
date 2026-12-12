import { normalizeRole, roleHomeRoute } from "@/utils/role";
import { calculateBookingTotals, canModifyAppointment, toNumber } from "@/utils/booking";
import { formatDistanceKm, formatDuration, formatPrice } from "@/utils/format";
import { buildMapsUrl, haversineKm } from "@/utils/maps";
import { serializeSalonFilters } from "@/utils/queryParams";

describe("role utils", () => {
  it("normalizes ROLE_* and lowercase roles to UserRole union", () => {
    expect(normalizeRole("ROLE_OWNER")).toBe("OWNER");
    expect(normalizeRole("ROLE_CUSTOMER")).toBe("CUSTOMER");
    expect(normalizeRole("staff")).toBe("STAFF");
    expect(normalizeRole("ROLE_ADMIN")).toBe("ADMIN");
    expect(() => normalizeRole("UNKNOWN_ROLE")).toThrow();
  });

  it("maps every role to its portal home route", () => {
    expect(roleHomeRoute("CUSTOMER")).toBe("/(customer)/explore");
    expect(roleHomeRoute("STAFF")).toBe("/(staff)/schedule");
    expect(roleHomeRoute("OWNER")).toBe("/(owner)/overview");
    expect(roleHomeRoute("ADMIN")).toBe("/(admin)/approvals");
  });
});

describe("booking & decimal utils", () => {
  it("coerces DRF decimal strings safely and calculates totals", () => {
    expect(toNumber("25.50")).toBe(25.5);
    expect(toNumber(null)).toBe(0);
    expect(toNumber("not-a-num")).toBe(0);

    const totals = calculateBookingTotals([
      { price: "25.00", duration_minutes: 30 },
      { price: 15.5, duration_minutes: 20 },
    ]);
    expect(totals).toEqual({ estimatedTotalPrice: 40.5, totalDurationMinutes: 50 });
  });

  it("enforces exact 2-hour cutoff boundary for customer cancellation/reschedule", () => {
    const now = new Date("2026-12-12T12:00:00.000Z");
    const justUnderTwoHours = new Date(now.getTime() + 119 * 60 * 1000 + 59 * 1000).toISOString();
    const justOverTwoHours = new Date(now.getTime() + 120 * 60 * 1000 + 1000).toISOString();
    const inThePast = new Date(now.getTime() - 60 * 1000).toISOString();

    expect(canModifyAppointment(justUnderTwoHours, now)).toBe(false);
    expect(canModifyAppointment(justOverTwoHours, now)).toBe(true);
    expect(canModifyAppointment(inThePast, now)).toBe(false);
  });
});

describe("format, maps, and queryParams utils", () => {
  it("formats AZN prices, distances, and durations cleanly", () => {
    expect(formatPrice("30.00")).toBe("30.00 ₼");
    expect(formatPrice(18.5)).toBe("18.50 ₼");
    expect(formatDistanceKm(2.456)).toBe("2.5 km");
    expect(formatDuration(90, "en")).toBe("1h 30m");
    expect(formatDuration(45, "az")).toBe("45 dəq");
  });

  it("computes Baku haversine distance and external maps URL", () => {
    const km = haversineKm(40.3777, 49.8519, 40.4003, 49.8506);
    expect(km).toBeGreaterThan(2.0);
    expect(km).toBeLessThan(3.0);
    expect(buildMapsUrl(40.3777, 49.8519, "Baku Barber")).toContain("40.3777");
  });

  it("serializes discovery query params and omits ALL or blank filters", () => {
    const serialized = serializeSalonFilters({
      search: "  Nizami ",
      city: "Baku",
      gender_type: "MEN",
      category_id: 2,
      min_rating: 4,
      min_price: 10,
      max_price: 80,
      lat: 40.3777,
      lng: 49.8519,
      radius_km: 5,
    });
    expect(serialized).toEqual({
      search: "Nizami",
      city: "Baku",
      gender_type: "MEN",
      category_id: 2,
      min_rating: 4,
      min_price: 10,
      max_price: 80,
      lat: 40.3777,
      lng: 49.8519,
      radius_km: 5,
    });

    const cleared = serializeSalonFilters({ search: "   ", gender_type: "ALL" });
    expect(cleared).toEqual({});
  });
});
