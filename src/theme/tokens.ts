import { Platform } from "react-native";
import type {
  AppointmentStatus,
  GenderApplicability,
  GenderType,
  ReviewModerationStatus,
  SalonStatus,
} from "@/types/enums";

export const fontFamilies = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semiBold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
} as const;

export const brandColors = {
  primary: "#111113",
  primaryDark: "#FAF8F5",
  secondary: "#B8431B",
  secondaryDark: "#F2845C",
  accentGold: "#C99A5B",
  accentGoldDark: "#DFB67A",
  success: "#047857",
  successDark: "#6EE7B7",
  warning: "#B45309",
  warningDark: "#FCD34D",
  danger: "#B91C1C",
  info: "#1D4ED8",
};

export const shadows = {
  card: Platform.select({
    web: {
      boxShadow: "0px 8px 24px rgba(17, 17, 19, 0.06)",
    },
    default: {
      shadowColor: "#111113",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 16,
      elevation: 2,
    },
  }),
  floating: Platform.select({
    web: {
      boxShadow: "0px 10px 28px rgba(17, 17, 19, 0.14)",
    },
    default: {
      shadowColor: "#111113",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 20,
      elevation: 6,
    },
  }),
  sheet: Platform.select({
    web: {
      boxShadow: "0px -6px 24px rgba(17, 17, 19, 0.08)",
    },
    default: {
      shadowColor: "#111113",
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 18,
      elevation: 5,
    },
  }),
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export interface BadgeTone {
  background: string;
  text: string;
  border: string;
}

export const genderBadgeColors: Record<GenderType | GenderApplicability, BadgeTone> = {
  MEN: { background: "#EEF2F6", text: "#1E3A5F", border: "#CBD5E1" },
  WOMEN: { background: "#FBF0F2", text: "#881337", border: "#F1CFD6" },
  UNISEX: { background: "#EFF6F4", text: "#115E59", border: "#C7E1DC" },
  ALL: { background: "#EFF6F4", text: "#115E59", border: "#C7E1DC" },
};

export const genderBadgeColorsDark: Record<GenderType | GenderApplicability, BadgeTone> = {
  MEN: { background: "#172231", text: "#93C5FD", border: "#293D57" },
  WOMEN: { background: "#2E161E", text: "#FDA4AF", border: "#532735" },
  UNISEX: { background: "#122B28", text: "#5EEAD4", border: "#214D48" },
  ALL: { background: "#122B28", text: "#5EEAD4", border: "#214D48" },
};

export const statusBadgeColors: Record<
  AppointmentStatus | SalonStatus | ReviewModerationStatus | "PAID" | "UNPAID",
  BadgeTone
> = {
  PENDING: { background: "#FFFBEB", text: "#B45309", border: "#FDE68A" },
  PENDING_REVIEW: { background: "#FFFBEB", text: "#B45309", border: "#FDE68A" },
  CONFIRMED: { background: "#EFF6FF", text: "#1D4ED8", border: "#BFDBFE" },
  IN_PROGRESS: { background: "#F4F4F5", text: "#0F0F10", border: "#D4D4D8" },
  COMPLETED: { background: "#ECFDF5", text: "#047857", border: "#A7F3D0" },
  APPROVED: { background: "#ECFDF5", text: "#047857", border: "#A7F3D0" },
  OK: { background: "#ECFDF5", text: "#047857", border: "#A7F3D0" },
  PAID: { background: "#ECFDF5", text: "#047857", border: "#A7F3D0" },
  UNPAID: { background: "#FFFBEB", text: "#B45309", border: "#FDE68A" },
  CHANGES_REQUESTED: { background: "#FFFBEB", text: "#B45309", border: "#FDE68A" },
  CANCELLED: { background: "#FEF2F2", text: "#B91C1C", border: "#FECACA" },
  REJECTED: { background: "#FEF2F2", text: "#B91C1C", border: "#FECACA" },
  SUSPENDED: { background: "#FEF2F2", text: "#B91C1C", border: "#FECACA" },
  HIDDEN: { background: "#FEF2F2", text: "#B91C1C", border: "#FECACA" },
  NO_SHOW: { background: "#F4F4F5", text: "#52525B", border: "#E4E4E7" },
};

export const statusBadgeColorsDark: Record<
  AppointmentStatus | SalonStatus | ReviewModerationStatus | "PAID" | "UNPAID",
  BadgeTone
> = {
  PENDING: { background: "#2E1D07", text: "#FCD34D", border: "#66400F" },
  PENDING_REVIEW: { background: "#2E1D07", text: "#FCD34D", border: "#66400F" },
  CONFIRMED: { background: "#0F1E3A", text: "#93C5FD", border: "#1E3A6E" },
  IN_PROGRESS: { background: "#27272A", text: "#FAFAFA", border: "#3F3F46" },
  COMPLETED: { background: "#06281E", text: "#6EE7B7", border: "#115E48" },
  APPROVED: { background: "#06281E", text: "#6EE7B7", border: "#115E48" },
  OK: { background: "#06281E", text: "#6EE7B7", border: "#115E48" },
  PAID: { background: "#06281E", text: "#6EE7B7", border: "#115E48" },
  UNPAID: { background: "#2E1D07", text: "#FCD34D", border: "#66400F" },
  CHANGES_REQUESTED: { background: "#2E1D07", text: "#FCD34D", border: "#66400F" },
  CANCELLED: { background: "#2F1010", text: "#FCA5A5", border: "#6B2222" },
  REJECTED: { background: "#2F1010", text: "#FCA5A5", border: "#6B2222" },
  SUSPENDED: { background: "#2F1010", text: "#FCA5A5", border: "#6B2222" },
  HIDDEN: { background: "#2F1010", text: "#FCA5A5", border: "#6B2222" },
  NO_SHOW: { background: "#222226", text: "#A1A1AA", border: "#3F3F46" },
};

export function getGenderBadgeTone(
  value: GenderType | GenderApplicability,
  isDark = false,
): BadgeTone {
  return isDark ? genderBadgeColorsDark[value] : genderBadgeColors[value];
}

export function getStatusBadgeTone(
  status: AppointmentStatus | SalonStatus | ReviewModerationStatus | "PAID" | "UNPAID",
  isDark = false,
): BadgeTone {
  return isDark ? statusBadgeColorsDark[status] : statusBadgeColors[status];
}
