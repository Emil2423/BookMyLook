import { toNumber } from "./booking";

/** Formats an AZN price consistently across DRF strings and JS numbers. */
export function formatPrice(amount: number | string | null | undefined): string {
  return `${toNumber(amount).toFixed(2)} ₼`;
}

/** Formats duration in minutes cleanly for English or Azerbaijani locales. */
export function formatDuration(minutes: number, locale: "en" | "az" = "en"): string {
  const mins = Math.max(0, Math.round(toNumber(minutes)));
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (locale === "az") {
    if (hours === 0) return `${rem} dəq`;
    if (rem === 0) return `${hours} saat`;
    return `${hours} saat ${rem} dəq`;
  }
  if (hours === 0) return `${rem}m`;
  if (rem === 0) return `${hours}h`;
  return `${hours}h ${rem}m`;
}

/** Formats distance in kilometers with 1 decimal place. */
export function formatDistanceKm(km: number): string {
  return `${toNumber(km).toFixed(1)} km`;
}

/** Formats ISO datetime in human-friendly Baku local notation. */
export function formatDateTime(iso: string, locale: "en" | "az" = "en"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  const tag = locale === "az" ? "az-AZ" : "en-US";
  try {
    return new Intl.DateTimeFormat(tag, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace("T", " ");
  }
}

/** Returns YYYY-MM-DD local date key. */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
