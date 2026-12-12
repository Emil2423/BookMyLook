import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  Divider,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { AvatarBadge } from "@/components/AvatarBadge";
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

const STEPS: (1 | 2 | 3 | 4)[] = [1, 2, 3, 4];

function formatDateChipLabel(dateStr: string): { weekday: string; day: string } {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return { weekday: dateStr, day: "" };
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  try {
    const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date);
    return { weekday, day: String(parts[2]).padStart(2, "0") };
  } catch {
    return { weekday: dateStr.slice(5), day: "" };
  }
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
      <Surface
        style={[
          styles.stepperBox,
          { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.outlineVariant },
        ]}
        elevation={1}
      >
        <View style={styles.stepperTrack}>
          {STEPS.map((s) => {
            const done = step > s;
            const active = step === s;
            return (
              <React.Fragment key={s}>
                <View
                  style={[
                    styles.stepCircle,
                    {
                      backgroundColor:
                        done || active ? theme.colors.primary : theme.colors.surfaceVariant,
                    },
                  ]}
                >
                  {done ? (
                    <MaterialCommunityIcons name="check" size={14} color={theme.colors.onPrimary} />
                  ) : (
                    <Text
                      variant="labelMedium"
                      style={{
                        color: active ? theme.colors.onPrimary : theme.colors.onSurfaceVariant,
                        fontWeight: "700",
                      }}
                    >
                      {s}
                    </Text>
                  )}
                </View>
                {s < 4 ? (
                  <View
                    style={[
                      styles.stepLine,
                      {
                        backgroundColor:
                          step > s ? theme.colors.primary : theme.colors.outlineVariant,
                      },
                    ]}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </View>
        <Text variant="titleMedium" style={styles.bold}>
          {t(`booking.step${step}`)}
        </Text>
      </Surface>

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
              style={[
                styles.choiceCard,
                {
                  borderColor: anyStaffRequested ? theme.colors.primary : theme.colors.outlineVariant,
                  backgroundColor: anyStaffRequested
                    ? theme.colors.primaryContainer
                    : theme.colors.surface,
                },
              ]}
              onPress={() => setAnyStaff(true)}
              testID="any-specialist-option"
            >
              <Card.Content style={styles.staffCardRow}>
                <View style={[styles.anyIconBox, { backgroundColor: theme.colors.secondaryContainer }]}>
                  <MaterialCommunityIcons
                    name="auto-fix"
                    size={22}
                    color={theme.colors.onSecondaryContainer}
                  />
                </View>
                <View style={styles.flex}>
                  <Text variant="titleSmall" style={styles.bold}>
                    {t("booking.anySpecialist")}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {t("booking.anySpecialistHint")}
                  </Text>
                </View>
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
              qualifiedStaff.map((sp) => {
                const isSelected = selectedStaffId === sp.id && !anyStaffRequested;
                return (
                  <Card
                    key={sp.id}
                    style={[
                      styles.choiceCard,
                      {
                        borderColor: isSelected ? theme.colors.primary : theme.colors.outlineVariant,
                        backgroundColor: isSelected
                          ? theme.colors.primaryContainer
                          : theme.colors.surface,
                      },
                    ]}
                    onPress={() => selectStaff(sp)}
                    testID={`select-staff-${sp.id}`}
                  >
                    <Card.Content style={styles.staffCardRow}>
                      <AvatarBadge name={sp.full_name} size={42} tone="secondary" />
                      <View style={styles.flex}>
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
                );
              })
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
                {dateChoices.map((dateStr) => {
                  const selected = selectedDate === dateStr;
                  const { weekday, day } = formatDateChipLabel(dateStr);
                  return (
                    <TouchableOpacity
                      key={dateStr}
                      onPress={() => setDate(dateStr)}
                      testID={`date-chip-${dateStr}`}
                      activeOpacity={0.85}
                    >
                      <Surface
                        style={[
                          styles.dateTile,
                          {
                            backgroundColor: selected
                              ? theme.colors.primary
                              : theme.colors.surface,
                            borderColor: selected
                              ? theme.colors.primary
                              : theme.colors.outlineVariant,
                          },
                        ]}
                        elevation={0}
                      >
                        <Text
                          variant="labelSmall"
                          style={{
                            color: selected ? theme.colors.onPrimary : theme.colors.onSurfaceVariant,
                          }}
                        >
                          {weekday}
                        </Text>
                        <Text
                          variant="titleMedium"
                          style={{
                            fontWeight: "800",
                            color: selected ? theme.colors.onPrimary : theme.colors.onSurface,
                          }}
                        >
                          {day || dateStr}
                        </Text>
                      </Surface>
                    </TouchableOpacity>
                  );
                })}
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
                  .map((slot) => {
                    const isPicked = selectedSlot?.start_datetime === slot.start_datetime;
                    return (
                      <Chip
                        key={slot.start_datetime}
                        icon="clock-outline"
                        selected={isPicked}
                        mode={isPicked ? "flat" : "outlined"}
                        onPress={() => setSlot(slot)}
                        testID={`slot-chip-${slot.start_time}`}
                      >
                        {slot.start_time}
                      </Chip>
                    );
                  })}
              </View>
            )}
          </View>
        ) : null}

        {step === 4 ? (
          <Surface
            style={[
              styles.reviewCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
            ]}
            elevation={1}
          >
            <Text variant="titleLarge" style={styles.bold}>
              {salon?.name}
            </Text>
            {selectedSlot ? (
              <View style={styles.iconLine}>
                <MaterialCommunityIcons
                  name="calendar-clock"
                  size={16}
                  color={theme.colors.primary}
                />
                <Text variant="bodyMedium">
                  {formatDateTime(selectedSlot.start_datetime, locale)} ·{" "}
                  {formatDuration(totals.totalDurationMinutes, locale)}
                </Text>
              </View>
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
              <Text variant="titleLarge" style={[styles.bold, { color: theme.colors.primary }]}>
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
            <View style={[styles.payHint, { backgroundColor: theme.colors.secondaryContainer }]}>
              <MaterialCommunityIcons
                name="cash-multiple"
                size={16}
                color={theme.colors.onSecondaryContainer}
              />
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSecondaryContainer, flex: 1 }}
              >
                {t("common.payAtSalonNotice")}
              </Text>
            </View>
          </Surface>
        ) : null}
      </ScrollView>

      <Surface
        style={[
          styles.footer,
          { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outlineVariant },
        ]}
        elevation={3}
      >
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
            icon="check-circle-outline"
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
  stepperBox: { padding: 16, gap: 10, borderBottomWidth: 1 },
  stepperTrack: { flexDirection: "row", alignItems: "center" },
  stepCircle: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  stepLine: { flex: 1, height: 2, marginHorizontal: 6 },
  body: { padding: 16, paddingBottom: 112 },
  gap: { gap: 12 },
  bold: { fontWeight: "700" },
  sectionTitle: { marginTop: 6, fontWeight: "700" },
  choiceCard: { borderRadius: 16, borderWidth: 1, marginBottom: 10 },
  staffCardRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  anyIconBox: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  staffRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  iconLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  dateTile: {
    width: 58,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    gap: 2,
  },
  reviewCard: { padding: 18, borderRadius: 18, borderWidth: 1, gap: 12 },
  divider: { marginVertical: 2 },
  payHint: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 10 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16,
    borderTopWidth: 1,
  },
});
