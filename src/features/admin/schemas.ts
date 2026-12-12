import { z } from "zod";
import i18n from "@/i18n";

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: () => i18n.t("admin.categoryName") }),
  description: z.string().optional(),
  is_active: z.boolean(),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;
