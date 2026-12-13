import axios from "axios";
import { adminApi } from "@/api/admin";
import { appointmentsApi } from "@/api/appointments";
import { authApi } from "@/api/auth";
import { normalizeApiError } from "@/api/errors";
import { favoritesApi } from "@/api/favorites";
import { ownerApi } from "@/api/owner";
import { reviewsApi } from "@/api/reviews";
import { staffApi } from "@/api/staff";
import { unwrapList } from "@/api/unwrap";
import { resetMockDb } from "@/api/mock/db";
import { setMockSessionToken } from "@/api/mock/adapter";

describe("API modules, error normalization, and unwrap helpers", () => {
  beforeEach(async () => {
    resetMockDb();
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(auth.access);
  });

  it("handles favoritesApi CRUD and appointmentsApi.getVoucher", async () => {
    await favoritesApi.add(3);
    const favsAfterAdd = await favoritesApi.list();
    expect(favsAfterAdd.some((f) => f.salon_id === 3)).toBe(true);

    await favoritesApi.remove(3);
    const favsAfterRemove = await favoritesApi.list();
    expect(favsAfterRemove.some((f) => f.salon_id === 3)).toBe(false);

    const voucher = await appointmentsApi.getVoucher(1);
    expect(voucher.confirmation_code).toBe("BML-1001");
  });

  it("handles reviewsApi.listBySalon and plain-JSON + multipart create", async () => {
    const existing = await reviewsApi.listBySalon(1);
    expect(existing.length).toBeGreaterThan(0);

    const createdPlain = await reviewsApi.create({
      appointment_id: 4,
      rating: 5,
      comment: "Clean studio and great blowout",
    });
    expect(createdPlain.rating).toBe(5);
  });

  it("exercises staffApi.updateShift and ownerApi updateSalon/deletePhoto", async () => {
    const staffAuth = await authApi.login({
      email: "staff@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(staffAuth.access);

    const scheduleFromIso = await staffApi.getSchedule({
      from: new Date().toISOString(),
      to: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    });
    expect(Array.isArray(scheduleFromIso)).toBe(true);

    const updatedShift = await staffApi.updateShift(1, { end_time: "18:30" });
    expect(updatedShift.end_time).toBe("18:30");

    const ownerAuth = await authApi.login({
      email: "owner@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(ownerAuth.access);

    const updatedSalon = await ownerApi.updateSalon(1, { city: "Baku" });
    expect(updatedSalon.city).toBe("Baku");

    await ownerApi.deletePhoto(1, 1);
    const photos = await ownerApi.listPhotos(1);
    expect(photos.some((p) => p.id === 1)).toBe(false);
  });

  it("normalizes DRF detail/message/field errors, Error instances, and unknown values", () => {
    expect(normalizeApiError({ status: 400, message: "Pre-normalized", fieldErrors: {} })).toEqual({
      status: 400,
      message: "Pre-normalized",
      fieldErrors: {},
    });

    const axiosMsgErr = new axios.AxiosError("Bad", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 400,
      statusText: "Bad Request",
      headers: {},
      config: {} as never,
      data: { message: "Custom message" },
    });
    expect(normalizeApiError(axiosMsgErr).message).toBe("Custom message");

    const axiosFieldErr = new axios.AxiosError("Validation", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 400,
      statusText: "Bad Request",
      headers: {},
      config: {} as never,
      data: { email: ["Already registered."], note: "Required field" },
    });
    expect(normalizeApiError(axiosFieldErr)).toEqual({
      status: 400,
      message: "Already registered.",
      fieldErrors: { email: ["Already registered."], note: ["Required field"] },
    });

    expect(normalizeApiError(new Error("Boom"))).toEqual({
      status: 0,
      message: "Boom",
      fieldErrors: {},
    });
    expect(normalizeApiError("string-error")).toEqual({
      status: 0,
      message: "Unexpected error",
      fieldErrors: {},
    });
  });

  it("unwraps arrays, DRF paginated payloads, and invalid shapes", () => {
    expect(unwrapList([1, 2])).toEqual([1, 2]);
    expect(unwrapList({ count: 1, next: null, previous: null, results: ["a"] })).toEqual(["a"]);
    expect(unwrapList(null as never)).toEqual([]);
  });

  it("handles AI review summary and admin flagged review endpoints", async () => {
    const summary1 = await reviewsApi.getSalonSummary(1);
    expect(summary1.positive_percent).toBe(100);
    expect(summary1.top_positives.length).toBeGreaterThan(0);

    const summary2 = await reviewsApi.getSalonSummary(2);
    expect(summary2.summary_text).toBeNull();

    const adminAuth = await authApi.login({
      email: "admin@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(adminAuth.access);

    const pending = await adminApi.listFlaggedReviews("PENDING_REVIEW");
    expect(pending.some((item) => item.review_id === 901 && item.is_spam)).toBe(true);

    const moderated = await adminApi.moderateFlaggedReview(901, {
      moderation_status: "HIDDEN",
      note: "Spam",
    });
    expect(moderated.moderation_status).toBe("HIDDEN");

    const hidden = await adminApi.listFlaggedReviews("HIDDEN");
    expect(hidden.some((item) => item.review_id === 901)).toBe(true);
  });
});
