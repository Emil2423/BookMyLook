import { z } from "zod";
import i18n from "@/i18n";

const HH_MM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const joinSalonSchema = z.object({
  invite_code: z
    .string()
    .trim()
    .min(3, { error: () => i18n.t("staff.inviteCodeLabel") }),
  specialization: z.string().optional(),
  bio: z.string().optional(),
});

export type JoinSalonFormValues = z.infer<typeof joinSalonSchema>;

export const shiftSchema = z
  .object({
    day_of_week: z.number().int().min(0).max(6),
    start_time: z
      .string()
      .regex(HH_MM_REGEX, { error: () => i18n.t("staff.invalidTimeRange") }),
    end_time: z
      .string()
      .regex(HH_MM_REGEX, { error: () => i18n.t("staff.invalidTimeRange") }),
  })
  .refine((val) => val.end_time > val.start_time, {
    error: () => i18n.t("staff.invalidTimeRange"),
    path: ["end_time"],
  });

export type ShiftFormValues = z.infer<typeof shiftSchema>;

export const timeOffSchema = z
  .object({
    start_datetime: z.string().min(1),
    end_datetime: z.string().min(1),
    type: z.enum(["BREAK", "LUNCH", "VACATION", "DAY_OFF"]),
    reason: z.string().optional(),
  })
  .refine(
    (val) => {
      const s = new Date(val.start_datetime).getTime();
      const e = new Date(val.end_datetime).getTime();
      return Number.isFinite(s) && Number.isFinite(e) && e > s;
    },
    {
      error: () => i18n.t("staff.invalidTimeRange"),
      path: ["end_datetime"],
    },
  );

export type TimeOffFormValues = z.infer<typeof timeOffSchema>;
