import type { AppointmentStatus, GenderApplicability, GenderType, SalonStatus } from "@/types/enums";

export const brandColors = {
  primary: "#6B2D5C", // Warm Plum
  primaryDark: "#E2A6D5",
  secondary: "#C88A3B", // Burnished Gold
  secondaryDark: "#EAC07B",
  success: "#1B7A6E",
  successDark: "#6CD4C3",
  warning: "#C77700",
  warningDark: "#F5BA5B",
  danger: "#B3261E",
  info: "#1E4E79",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export interface BadgeTone {
  background: string;
  text: string;
  border: string;
}

export const genderBadgeColors: Record<GenderType | GenderApplicability, BadgeTone> = {
  MEN: { background: "#E3EEF8", text: "#1E4E79", border: "#9DC0E0" },
  WOMEN: { background: "#FCE8F0", text: "#B03A6B", border: "#ECA8C4" },
  UNISEX: { background: "#E2F4F1", text: "#1B7A6E", border: "#9AD4CB" },
  ALL: { background: "#E2F4F1", text: "#1B7A6E", border: "#9AD4CB" },
};

export const genderBadgeColorsDark: Record<GenderType | GenderApplicability, BadgeTone> = {
  MEN: { background: "#182C3D", text: "#96C4EB", border: "#2F5170" },
  WOMEN: { background: "#3B1B2A", text: "#F2A8C4", border: "#66314A" },
  UNISEX: { background: "#143530", text: "#8CDCD0", border: "#285E55" },
  ALL: { background: "#143530", text: "#8CDCD0", border: "#285E55" },
};

export const statusBadgeColors: Record<AppointmentStatus | SalonStatus | "PAID" | "UNPAID", BadgeTone> = {
  PENDING: { background: "#FFF4E0", text: "#9A5B00", border: "#F5CE87" },
  CONFIRMED: { background: "#E3EEF8", text: "#1E4E79", border: "#9DC0E0" },
  IN_PROGRESS: { background: "#F3E8F5", text: "#6B2D5C", border: "#D5A7CA" },
  COMPLETED: { background: "#E2F4F1", text: "#1B7A6E", border: "#9AD4CB" },
  APPROVED: { background: "#E2F4F1", text: "#1B7A6E", border: "#9AD4CB" },
  PAID: { background: "#E2F4F1", text: "#1B7A6E", border: "#9AD4CB" },
  UNPAID: { background: "#FFF4E0", text: "#9A5B00", border: "#F5CE87" },
  CHANGES_REQUESTED: { background: "#FFF4E0", text: "#9A5B00", border: "#F5CE87" },
  CANCELLED: { background: "#FCEAE9", text: "#B3261E", border: "#F0ACA8" },
  REJECTED: { background: "#FCEAE9", text: "#B3261E", border: "#F0ACA8" },
  SUSPENDED: { background: "#FCEAE9", text: "#B3261E", border: "#F0ACA8" },
  NO_SHOW: { background: "#ECECEF", text: "#54565E", border: "#C4C6CE" },
};

export const statusBadgeColorsDark: Record<AppointmentStatus | SalonStatus | "PAID" | "UNPAID", BadgeTone> = {
  PENDING: { background: "#3B290B", text: "#F6CB77", border: "#6E4D16" },
  CONFIRMED: { background: "#182C3D", text: "#96C4EB", border: "#2F5170" },
  IN_PROGRESS: { background: "#381B33", text: "#E6A9D8", border: "#66345C" },
  COMPLETED: { background: "#143530", text: "#8CDCD0", border: "#285E55" },
  APPROVED: { background: "#143530", text: "#8CDCD0", border: "#285E55" },
  PAID: { background: "#143530", text: "#8CDCD0", border: "#285E55" },
  UNPAID: { background: "#3B290B", text: "#F6CB77", border: "#6E4D16" },
  CHANGES_REQUESTED: { background: "#3B290B", text: "#F6CB77", border: "#6E4D16" },
  CANCELLED: { background: "#3D1818", text: "#F4ABA6", border: "#6D2E2D" },
  REJECTED: { background: "#3D1818", text: "#F4ABA6", border: "#6D2E2D" },
  SUSPENDED: { background: "#3D1818", text: "#F4ABA6", border: "#6D2E2D" },
  NO_SHOW: { background: "#292930", text: "#C7C9D1", border: "#484952" },
};

export function getGenderBadgeTone(
  value: GenderType | GenderApplicability,
  isDark = false,
): BadgeTone {
  return isDark ? genderBadgeColorsDark[value] : genderBadgeColors[value];
}

export function getStatusBadgeTone(
  status: AppointmentStatus | SalonStatus | "PAID" | "UNPAID",
  isDark = false,
): BadgeTone {
  return isDark ? statusBadgeColorsDark[status] : statusBadgeColors[status];
}
