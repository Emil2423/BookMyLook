import { z } from "zod";
import i18n from "@/i18n";

export const reviewSchema = z.object({
  rating: z.number().min(1, { error: () => i18n.t("bookings.reviewRatingError") }).max(5),
  comment: z.string().trim().min(2, { error: () => i18n.t("bookings.reviewCommentError") }),
});

export type ReviewFormValues = z.infer<typeof reviewSchema>;
