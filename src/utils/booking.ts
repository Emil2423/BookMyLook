import type { Service } from "@/types/models";

export const CANCELLATION_CUTOFF_HOURS = 2;

/** Coerces DRF DecimalField strings or numbers safely to finite JS numbers. */
export function toNumber(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === "") {
    return 0;
  }
  const num = typeof value === "number" ? value : Number(String(value).trim());
  return Number.isFinite(num) ? num : 0;
}

/** Computes cumulative estimated price and duration across selected services. */
export function calculateBookingTotals(
  services: Array<Pick<Service, "price" | "duration_minutes">>,
): { estimatedTotalPrice: number; totalDurationMinutes: number } {
  let priceCents = 0;
  let totalDurationMinutes = 0;

  for (const service of services) {
    priceCents += Math.round(toNumber(service.price) * 100);
    totalDurationMinutes += toNumber(service.duration_minutes);
  }

  return {
    estimatedTotalPrice: priceCents / 100,
    totalDurationMinutes,
  };
}

/** Returns true only when >= cutoffHours remain before appointment start time. */
export function canModifyAppointment(
  startDatetime: string,
  now: Date = new Date(),
  cutoffHours: number = CANCELLATION_CUTOFF_HOURS,
): boolean {
  const startMs = new Date(startDatetime).getTime();
  if (!Number.isFinite(startMs)) {
    return false;
  }
  const diffMs = startMs - now.getTime();
  const cutoffMs = cutoffHours * 60 * 60 * 1000;
  return diffMs >= cutoffMs;
}
