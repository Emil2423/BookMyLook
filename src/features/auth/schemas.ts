import { z } from "zod";
import i18n from "@/i18n";

export const loginSchema = z.object({
  email: z.string().trim().email({ error: () => i18n.t("auth.validation.emailInvalid") }),
  password: z.string().min(1, { error: () => i18n.t("auth.validation.passwordMin") }),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  full_name: z.string().trim().min(2, { error: () => i18n.t("auth.validation.fullNameRequired") }),
  email: z.string().trim().email({ error: () => i18n.t("auth.validation.emailInvalid") }),
  phone: z
    .string()
    .trim()
    .min(7, { error: () => i18n.t("auth.validation.phoneInvalid") })
    .max(20, { error: () => i18n.t("auth.validation.phoneInvalid") }),
  password: z.string().min(8, { error: () => i18n.t("auth.validation.passwordMin") }),
  role: z.enum(["CUSTOMER", "STAFF", "OWNER"]),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
