import { z } from "zod";
import i18n from "@/i18n";

export const salonFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: () => i18n.t("owner.salonName") }),
  description: z.string().optional(),
  gender_type: z.enum(["MEN", "WOMEN", "UNISEX"]),
  address: z
    .string()
    .trim()
    .min(3, { error: () => i18n.t("owner.address") }),
  city: z
    .string()
    .trim()
    .min(2, { error: () => i18n.t("owner.city") }),
  phone: z
    .string()
    .trim()
    .min(7, { error: () => i18n.t("auth.validation.phoneInvalid") })
    .max(20, { error: () => i18n.t("auth.validation.phoneInvalid") }),
  email: z
    .string()
    .trim()
    .email({ error: () => i18n.t("auth.validation.emailInvalid") }),
  tax_id: z
    .string()
    .trim()
    .min(4, { error: () => i18n.t("owner.taxId") }),
});

export type SalonFormValues = z.infer<typeof salonFormSchema>;

export const serviceFormSchema = z.object({
  category_id: z.number().int().positive(),
  name: z
    .string()
    .trim()
    .min(2, { error: () => i18n.t("owner.serviceName") }),
  description: z.string().optional(),
  gender_applicability: z.enum(["MEN", "WOMEN", "ALL"]),
  price: z
    .number({ error: () => i18n.t("owner.invalidPrice") })
    .positive({ error: () => i18n.t("owner.invalidPrice") }),
  duration_minutes: z
    .number({ error: () => i18n.t("owner.invalidDuration") })
    .int({ error: () => i18n.t("owner.invalidDuration") })
    .min(10, { error: () => i18n.t("owner.invalidDuration") })
    .refine((v) => v % 5 === 0, {
      error: () => i18n.t("owner.invalidDuration"),
    }),
  is_active: z.boolean(),
});

export type ServiceFormValues = z.infer<typeof serviceFormSchema>;

export const addStaffSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email({ error: () => i18n.t("auth.validation.emailInvalid") }),
    full_name: z.string().optional(),
    phone: z.string().optional(),
    password: z.string().optional(),
    specialization: z.string().optional(),
    service_ids: z.array(z.number().int()).default([]),
  })
  .superRefine((val, ctx) => {
    const creatingNew = Boolean(val.full_name?.trim()) || Boolean(val.phone?.trim());
    const pw = val.password?.trim() ?? "";
    if ((creatingNew || pw.length > 0) && pw.length < 8) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: i18n.t("owner.staffPasswordRequired"),
      });
    }
  });

export type AddStaffFormValues = z.infer<typeof addStaffSchema>;
