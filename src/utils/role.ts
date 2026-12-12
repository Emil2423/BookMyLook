import type { UserRole } from "@/types/enums";

const VALID_ROLES = new Set<UserRole>(["CUSTOMER", "STAFF", "OWNER", "ADMIN"]);

/** Normalizes incoming JWT role claims (e.g. ROLE_OWNER or owner -> OWNER). */
export function normalizeRole(raw: string): UserRole {
  const cleaned = raw.trim().toUpperCase().replace(/^ROLE_/, "");
  if (VALID_ROLES.has(cleaned as UserRole)) {
    return cleaned as UserRole;
  }
  throw new Error(`Unsupported user role: "${raw}"`);
}

/** Returns the default Expo Router landing route for a normalized role. */
export function roleHomeRoute(role: UserRole): string {
  switch (role) {
    case "CUSTOMER":
      return "/(customer)/explore";
    case "STAFF":
      return "/(staff)/schedule";
    case "OWNER":
      return "/(owner)/overview";
    case "ADMIN":
      return "/(admin)/approvals";
  }
}
