import React, { useState } from "react";
import { StyleSheet } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Dialog, HelperText, Portal, TextInput } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { reviewsApi } from "@/api/reviews";
import { ImageUploadField } from "@/components/ImageUploadField";
import { StarRating } from "@/components/StarRating";
import type { Appointment, LocalFileAsset } from "@/types/models";
import { reviewSchema, type ReviewFormValues } from "./reviewSchema";

interface ReviewModalProps {
  appointment: Appointment | null;
  onDismiss: () => void;
}

function ReviewDialogBody({
  appointment,
  onDismiss,
}: {
  appointment: Appointment;
  onDismiss: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [photos, setPhotos] = useState<LocalFileAsset[]>([]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, comment: "" },
  });

  const mutation = useMutation({
    mutationFn: (values: ReviewFormValues) =>
      reviewsApi.create({
        appointment_id: appointment.id,
        rating: values.rating,
        comment: values.comment,
        photos,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["salon", appointment.salon_id] });
      void queryClient.invalidateQueries({ queryKey: ["salon", appointment.salon_id, "reviews"] });
      void queryClient.invalidateQueries({
        queryKey: ["salon", appointment.salon_id, "review-summary"],
      });
      void queryClient.invalidateQueries({ queryKey: ["salons"] });
      onDismiss();
    },
  });

  const apiErr = mutation.error ? normalizeApiError(mutation.error).message : null;

  return (
    <Dialog visible onDismiss={onDismiss}>
      <Dialog.Title>{t("bookings.reviewTitle")}</Dialog.Title>
      <Dialog.Content style={styles.content}>
        <Controller
          control={control}
          name="rating"
          render={({ field: { value, onChange } }) => (
            <StarRating rating={value} interactive onChange={onChange} />
          )}
        />
        <HelperText type="error" visible={Boolean(errors.rating)}>
          {errors.rating?.message}
        </HelperText>

        <Controller
          control={control}
          name="comment"
          render={({ field: { value, onChange, onBlur } }) => (
            <TextInput
              label={t("bookings.reviewComment")}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              mode="outlined"
              testID="review-comment-input"
              error={Boolean(errors.comment)}
            />
          )}
        />
        <HelperText type="error" visible={Boolean(errors.comment || apiErr)}>
          {errors.comment?.message ?? apiErr}
        </HelperText>

        <ImageUploadField
          label={t("common.addPhoto")}
          assets={photos}
          multiple
          onChange={setPhotos}
          testID="review-photos-field"
        />
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>{t("common.cancel")}</Button>
        <Button
          mode="contained"
          loading={mutation.isPending}
          disabled={mutation.isPending}
          onPress={() =>
            void handleSubmit(async (v) => {
              try {
                await mutation.mutateAsync(v);
              } catch {
                // Normalized error displayed inside dialog via mutation.error
              }
            })()
          }
          testID="submit-review-btn"
        >
          {t("common.submit")}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

export function ReviewModal({ appointment, onDismiss }: ReviewModalProps) {
  return (
    <Portal>
      {appointment ? <ReviewDialogBody appointment={appointment} onDismiss={onDismiss} /> : null}
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 6 },
});
