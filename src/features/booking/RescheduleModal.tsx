import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Chip, Dialog, Portal, Text } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { ErrorBanner } from "@/components/ErrorBanner";
import { normalizeApiError } from "@/api/errors";
import type { Appointment, TimeSlot } from "@/types/models";
import { toDateKey } from "@/utils/format";
import { useRescheduleAppointmentMutation, useSalonSlotsQuery } from "./useBooking";

interface RescheduleModalProps {
  appointment: Appointment | null;
  onDismiss: () => void;
}

function RescheduleDialogBody({
  appointment,
  onDismiss,
}: {
  appointment: Appointment;
  onDismiss: () => void;
}) {
  const { t } = useTranslation();
  const [dateChoices] = useState<string[]>(() =>
    [1, 2, 3, 4].map((offset) => toDateKey(new Date(Date.now() + offset * 24 * 60 * 60 * 1000))),
  );
  const [selectedDate, setSelectedDate] = useState<string>(dateChoices[0]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const serviceIds = appointment.services.map((s) => s.service_id);
  const slotsQuery = useSalonSlotsQuery(
    appointment.salon_id,
    selectedDate,
    serviceIds,
    appointment.any_staff_requested ? null : appointment.staff_id,
  );
  const rescheduleMutation = useRescheduleAppointmentMutation();

  const handleConfirm = async () => {
    if (!selectedSlot) return;
    setErrorMsg(null);
    try {
      await rescheduleMutation.mutateAsync({
        appointmentId: appointment.id,
        payload: {
          start_datetime: selectedSlot.start_datetime,
          staff_id: appointment.any_staff_requested ? null : (appointment.staff_id ?? null),
          any_staff_requested: appointment.any_staff_requested,
        },
      });
      onDismiss();
    } catch (err) {
      setErrorMsg(normalizeApiError(err).message);
      void slotsQuery.refetch();
    }
  };

  const openSlots = (slotsQuery.data ?? []).filter((s) => s.available);

  return (
    <Dialog visible onDismiss={onDismiss}>
      <Dialog.Title>{t("bookings.rescheduleTitle")}</Dialog.Title>
      <Dialog.Content style={styles.content}>
        <ErrorBanner message={errorMsg} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.row}>
            {dateChoices.map((d) => (
              <Chip
                key={d}
                selected={selectedDate === d}
                onPress={() => {
                  setSelectedDate(d);
                  setSelectedSlot(null);
                }}
              >
                {d}
              </Chip>
            ))}
          </View>
        </ScrollView>

        {slotsQuery.isLoading ? (
          <ActivityIndicator />
        ) : openSlots.length === 0 ? (
          <Text variant="bodySmall">{t("booking.noSlots")}</Text>
        ) : (
          <View style={styles.row}>
            {openSlots.map((slot) => (
              <Chip
                key={slot.start_datetime}
                selected={selectedSlot?.start_datetime === slot.start_datetime}
                onPress={() => setSelectedSlot(slot)}
                testID={`reschedule-slot-${slot.start_time}`}
              >
                {slot.start_time}
              </Chip>
            ))}
          </View>
        )}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>{t("common.cancel")}</Button>
        <Button
          mode="contained"
          disabled={!selectedSlot || rescheduleMutation.isPending}
          loading={rescheduleMutation.isPending}
          onPress={() => void handleConfirm()}
          testID="confirm-reschedule-btn"
        >
          {t("common.confirm")}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

export function RescheduleModal({ appointment, onDismiss }: RescheduleModalProps) {
  return (
    <Portal>
      {appointment ? <RescheduleDialogBody appointment={appointment} onDismiss={onDismiss} /> : null}
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
