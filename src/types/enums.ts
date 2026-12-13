export type UserRole = "CUSTOMER" | "STAFF" | "OWNER" | "ADMIN";

export type GenderType = "MEN" | "WOMEN" | "UNISEX";

export type GenderApplicability = "MEN" | "WOMEN" | "ALL";

export type SalonStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CHANGES_REQUESTED"
  | "SUSPENDED";

export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type PaymentMethod = "CASH" | "CARD_AT_POS";

export type PaymentStatus = "UNPAID" | "PAID";

export type TimeOffType = "BREAK" | "LUNCH" | "VACATION" | "DAY_OFF";

export type NotificationType =
  | "BOOKING_CONFIRMED"
  | "REMINDER"
  | "CANCELLED"
  | "STATUS_CHANGED";

export type DevicePlatform = "ANDROID" | "IOS";

export type ReviewSentiment = "positive" | "neutral" | "negative";

export type ReviewModerationStatus = "OK" | "PENDING_REVIEW" | "HIDDEN";
