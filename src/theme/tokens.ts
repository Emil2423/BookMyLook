import type { AppointmentStatus, GenderApplicability, GenderType, SalonStatus } from "@/types/enums";

export const brandColors = {
  primary: "#6B2D5C", // Warm Plum
  primaryDark: "#D69AC7",
  secondary: "#C88A3B", // Soft Gold
  secondaryDark: "#E6B56E",
  success: "#1B7A6E",
  warning: "#C77700",
  danger: "#B3261E",
  info: "#1E4E79",
};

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
