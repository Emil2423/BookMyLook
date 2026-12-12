import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  Divider,
  ProgressBar,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ServiceRow } from "@/components/ServiceRow";
import { StarRating } from "@/components/StarRating";
import { normalizeApiError } from "@/api/errors";
import { useSalonDetailQuery } from "@/features/salons/useSalons";
import { useBookingDraftStore } from "@/store/bookingDraftStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { formatDateTime, formatDuration, formatPrice, toDateKey } from "@/utils/format";
import { useCreateAppointmentMutation, useSalonSlotsQuery } from "./useBooking";

interface BookingWizardScreenProps {
  salonId: number;
}

export function BookingWizardScreen({ salonId }: BookingWizardScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const locale = usePreferencesStore((s) => s.locale);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [conflictAlert, setConflictAlert] = useState<string | null>(null);

  const salonQuery = useSalonDetailQuery(salonId);
  const setSalon = useBookingDraftStore((s) => s.setSalon);
  const selectedServices = useBookingDraftStore((s) => s.selectedServices);
  const selectedStaffId = useBookingDraftStore((s) => s.selectedStaffId);
  const anyStaffRequested = useBookingDraftStore((s) => s.anyStaffRequested);
  const selectedDate = useBookingDraftStore((s) => s.selectedDate);
  const selectedSlot = useBookingDraftStore((s) => s.selectedSlot);
  const customerNote = useBookingDraftStore((s) => s.customerNote);
  const toggleService = useBookingDraftStore((s) => s.toggleService);
  const selectStaff = useBookingDraftStore((s) => s.selectStaff);
  const setAnyStaff = useBookingDraftStore((s) => s.setAnyStaff);
  const setDate = useBookingDraftStore((s) => s.setDate);
  const setSlot = useBookingDraftStore((s) => s.setSlot);
  const setNote = useBookingDraftStore((s) => s.setNote);
  const getTotals = useBookingDraftStore((s) => s.getTotals);
  const reset = useBookingDraftStore((s) => s.reset);

  useEffect(() => {
    if (salonId > 0) {
      setSalon(salonId);
    }
  }, [salonId, setSalon]);

  const serviceIds = useMemo(() => selectedServices.map((s) => s.id), [selectedServices]);
  const slotsQuery = useSalonSlotsQuery(
    salonId,
    selectedDate,
    serviceIds,
    anyStaffRequested ? null : selectedStaffId,
  );
  const createMutation = useCreateAppointmentMutation(salonId);

  const [dateChoices] = useState<string[]>(() =>
    [0, 1, 2, 3, 4].map((offset) => toDateKey(new Date(Date.now() + offset * 24 * 60 * 60 * 1000))),
  );

  const salon = salonQuery.data;
  const qualifiedStaff = useMemo(() => {
    const roster = salon?.staff ?? [];
    if (serviceIds.length === 0) return roster;
    return roster.filter((sp) => serviceIds.every((id) => sp.service_ids.includes(id)));
  }, [salon?.staff, serviceIds]);

  const totals = getTotals();

  const handleConfirm = async () => {
    if (!selectedSlot || serviceIds.length === 0) return;
    setConflictAlert(null);
    try {
      const created = await createMutation.mutateAsync({
        salon_id: salonId,
        service_ids: serviceIds,
        staff_id: anyStaffRequested ? null : selectedStaffId,
        any_staff_requested: anyStaffRequested,
        start_datetime: selectedSlot.start_datetime,
        customer_note: customerNote.trim() || undefined,
      });
      reset();
      router.replace(`/(customer)/voucher/${created.id}`);
    } catch (err) {
      const parsed = normalizeApiError(err);
      if (parsed.status === 409) {
        setSlot(null);
        setConflictAlert(t("booking.slotConflictMessage"));
        await slotsQuery.refetch();
        setStep(3);
      } else {
        setConflictAlert(parsed.message);
      }
    }
  };

  if (salonQuery.isLoading) {
    return <ActivityIndicator size="large" style={styles.loader} />;
  }

  const canProceed =
    (step === 1 && selectedServices.length > 0) ||
    (step === 2 && (anyStaffRequested || selectedStaffId !== null)) ||
    (step === 3 && selectedSlot !== null);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <View style={styles.progressHeader}>
        <Text variant="titleMedium" style={styles.bold}>
          {t(`booking.step${step}`)}
        </Text>
        <ProgressBar progress={step / 4} style={styles.progress} />
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <ErrorBanner message={conflictAlert} />

        {step === 1 ? (
          <View>
            {(salon?.services ?? []).map((svc) => (
              <ServiceRow
                key={svc.id}
                service={svc}
                selected={selectedServices.some((s) => s.id === svc.id)}
                onToggle={() => toggleService(svc, salon?.staff)}
              />
            ))}
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.gap}>
            <Card
              mode={anyStaffRequested ? "contained" : "outlined"}
              onPress={() => setAnyStaff(true)}
              testID="any-specialist-option"
            >
              <Card.Content>
                <Text variant="titleSmall" style={styles.bold}>
                  {t("booking.anySpecialist")}
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t("booking.anySpecialistHint")}
                </Text>
              </Card.Content>
            </Card>

            <Text variant="titleSmall" style={styles.sectionTitle}>
              {t("booking.qualifiedSpecialists")}
            </Text>

            {qualifiedStaff.length === 0 ? (
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {t("booking.noQualifiedStaff")}
              </Text>
            ) : (
              qualifiedStaff.map((sp) => (
                <Card
                  key={sp.id}
                  mode={selectedStaffId === sp.id && !anyStaffRequested ? "contained" : "outlined"}
                  onPress={() => selectStaff(sp)}
                  testID={`select-staff-${sp.id}`}
                >
                  <Card.Content style={styles.staffRow}>
                    <View>
                      <Text variant="titleSmall" style={styles.bold}>
                        {sp.full_name}
                      </Text>
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {sp.specialization}
                      </Text>
                    </View>
                    <StarRating rating={sp.avg_rating} />
                  </Card.Content>
                </Card>
              ))
            )}
          </View>
        ) : null}

        {step === 3 ? (
          <View style={styles.gap}>
            <Text variant="titleSmall" style={styles.bold}>
              {t("booking.selectDate")}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chipWrap}>
                {dateChoices.map((dateStr) => (
                  <Chip
                    key={dateStr}
                    selected={selectedDate === dateStr}
                    onPress={() => setDate(dateStr)}
                    testID={`date-chip-${dateStr}`}
                  >
                    {dateStr}
                  </Chip>
                ))}
              </View>
            </ScrollView>

            <Text variant="titleSmall" style={styles.bold}>
              {t("booking.availableSlots")}
            </Text>

            {slotsQuery.isLoading ? (
              <ActivityIndicator />
            ) : (slotsQuery.data ?? []).filter((sl) => sl.available).length === 0 ? (
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {t("booking.noSlots")}
              </Text>
            ) : (
              <View style={styles.chipWrap}>
                {(slotsQuery.data ?? [])
                  .filter((sl) => sl.available)
                  .map((slot) => (
                    <Chip
                      key={slot.start_datetime}
                      selected={selectedSlot?.start_datetime === slot.start_datetime}
                      onPress={() => setSlot(slot)}
                      testID={`slot-chip-${slot.start_time}`}
                    >
                      {slot.start_time}
                    </Chip>
                  ))}
              </View>
            )}
          </View>
        ) : null}

        {step === 4 ? (
          <Surface style={styles.reviewCard} elevation={1}>
            <Text variant="titleMedium" style={styles.bold}>
              {salon?.name}
            </Text>
            {selectedSlot ? (
              <Text variant="bodyMedium">
                {formatDateTime(selectedSlot.start_datetime, locale)} ·{" "}
                {formatDuration(totals.totalDurationMinutes, locale)}
              </Text>
            ) : null}
            <Divider style={styles.divider} />
            {selectedServices.map((svc) => (
              <View key={svc.id} style={styles.staffRow}>
                <Text variant="bodyMedium">{svc.name}</Text>
                <Text variant="bodyMedium" style={styles.bold}>
                  {formatPrice(svc.price)}
                </Text>
              </View>
            ))}
            <Divider style={styles.divider} />
            <View style={styles.staffRow}>
              <Text variant="titleSmall" style={styles.bold}>
                {t("booking.estimatedTotal")}
              </Text>
              <Text variant="titleMedium" style={[styles.bold, { color: theme.colors.primary }]}>
                {formatPrice(totals.estimatedTotalPrice)}
              </Text>
            </View>
            <TextInput
              label={t("booking.customerNote")}
              placeholder={t("booking.customerNotePlaceholder")}
              value={customerNote}
              onChangeText={setNote}
              multiline
              mode="outlined"
              testID="booking-note-input"
            />
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t("common.payAtSalonNotice")}
            </Text>
          </Surface>
        ) : null}
      </ScrollView>

      <Surface style={styles.footer} elevation={3}>
        <Button
          mode="outlined"
          onPress={() => (step === 1 ? router.back() : setStep((s) => (s - 1) as 1 | 2 | 3 | 4))}
        >
          {t("common.back")}
        </Button>

        {step < 4 ? (
          <Button
            mode="contained"
            disabled={!canProceed}
            onPress={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
            testID="wizard-next-step"
          >
            {t("common.next")}
          </Button>
        ) : (
          <Button
            mode="contained"
            loading={createMutation.isPending}
            disabled={createMutation.isPending}
            onPress={() => void handleConfirm()}
            testID="booking-submit-btn"
          >
            {t("booking.confirmBooking")}
          </Button>
        )}
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loader: { marginTop: 60 },
  progressHeader: { padding: 16, gap: 8 },
  progress: { height: 6, borderRadius: 3 },
  body: { padding: 16, paddingBottom: 100 },
  gap: { gap: 10 },
  bold: { fontWeight: "700" },
  sectionTitle: { marginTop: 8, fontWeight: "700" },
  staffRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  reviewCard: { padding: 16, borderRadius: 14, gap: 10 },
  divider: { marginVertical: 4 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#E4DCE6",
  },
});
