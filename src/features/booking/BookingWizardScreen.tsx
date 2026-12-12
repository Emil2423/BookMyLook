import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Button,
  Divider,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { AvatarBadge } from "@/components/AvatarBadge";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ServiceRow } from "@/components/ServiceRow";
import { StarRating } from "@/components/StarRating";
import { useSalonDetailQuery } from "@/features/salons/useSalons";
import { useBookingDraftStore } from "@/store/bookingDraftStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies } from "@/theme/tokens";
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
      <View
        style={[
          styles.stepperBox,
          { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.outlineVariant },
        ]}
      >
        <View style={styles.progressTrack}>
          {STEPS.map((s) => (
            <View
              key={s}
              style={[
                styles.progressSegment,
                {
                  backgroundColor:
                    step >= s ? theme.colors.primary : theme.colors.outlineVariant,
                },
              ]}
            />
          ))}
        </View>
        <Text variant="labelSmall" style={[styles.eyebrow, { color: theme.colors.onSurfaceVariant }]}>
          STEP {step} OF 4
        </Text>
        <Text variant="headlineSmall" style={[styles.bold, { color: theme.colors.onSurface }]}>
          {t(`booking.step${step}`)}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <ErrorBanner message={conflictAlert} />

        {step === 1 ? (
          <View
            style={[
              styles.surfaceList,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
          >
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
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setAnyStaff(true)}
              testID="any-specialist-option"
              style={[
                styles.choiceRow,
                {
                  borderColor: anyStaffRequested ? theme.colors.primary : theme.colors.outlineVariant,
                  borderWidth: anyStaffRequested ? 1.5 : 1,
                  backgroundColor: theme.colors.surface,
                },
              ]}
            >
              <View style={[styles.anyIconBox, { backgroundColor: theme.colors.surfaceVariant }]}>
                <MaterialCommunityIcons name="auto-fix" size={20} color={theme.colors.onSurface} />
              </View>
              <View style={styles.flex}>
                <Text variant="titleSmall" style={[styles.semi, { color: theme.colors.onSurface }]}>
                  {t("booking.anySpecialist")}
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {t("booking.anySpecialistHint")}
                </Text>
              </View>
            </TouchableOpacity>

            <Text
              variant="labelSmall"
              style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}
            >
              {t("booking.qualifiedSpecialists").toUpperCase()}
            </Text>

            {qualifiedStaff.length === 0 ? (
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {t("booking.noQualifiedStaff")}
              </Text>
            ) : (
              qualifiedStaff.map((sp) => {
                const isSelected = selectedStaffId === sp.id && !anyStaffRequested;
                return (
                  <TouchableOpacity
                    key={sp.id}
                    activeOpacity={0.8}
                    onPress={() => selectStaff(sp)}
                    testID={`select-staff-${sp.id}`}
                    style={[
                      styles.choiceRow,
                      {
                        borderColor: isSelected ? theme.colors.primary : theme.colors.outlineVariant,
                        borderWidth: isSelected ? 1.5 : 1,
                        backgroundColor: theme.colors.surface,
                      },
                    ]}
                  >
                    <AvatarBadge name={sp.full_name} size={42} tone="primary" />
                    <View style={styles.flex}>
                      <Text variant="titleSmall" style={[styles.semi, { color: theme.colors.onSurface }]}>
                        {sp.full_name}
                      </Text>
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {sp.specialization}
                      </Text>
                    </View>
                    <StarRating rating={sp.avg_rating} />
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        ) : null}

        {step === 3 ? (
          <View style={styles.gap}>
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t("booking.selectDate").toUpperCase()}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.dateRow}>
                {dateChoices.map((dateStr) => {
                  const selected = selectedDate === dateStr;
                  const { weekday, day } = formatDateChipLabel(dateStr);
                  return (
                    <TouchableOpacity
                      key={dateStr}
                      onPress={() => setDate(dateStr)}
                      testID={`date-chip-${dateStr}`}
                      activeOpacity={0.85}
                      style={[
                        styles.dateTile,
                        {
                          backgroundColor: selected ? theme.colors.primary : theme.colors.surface,
                          borderColor: selected ? theme.colors.primary : theme.colors.outlineVariant,
                        },
                      ]}
                    >
                      <Text
                        variant="labelSmall"
                        style={{
                          color: selected ? theme.colors.onPrimary : theme.colors.onSurfaceVariant,
                        }}
                      >
                        {weekday.toUpperCase()}
                      </Text>
                      <Text
                        variant="titleMedium"
                        style={{
                          fontFamily: fontFamilies.bold,
                          color: selected ? theme.colors.onPrimary : theme.colors.onSurface,
                        }}
                      >
                        {day || dateStr}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
              {t("booking.availableSlots").toUpperCase()}
            </Text>

            {slotsQuery.isLoading ? (
              <ActivityIndicator />
            ) : (slotsQuery.data ?? []).filter((sl) => sl.available).length === 0 ? (
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {t("booking.noSlots")}
              </Text>
            ) : (
              <View style={styles.slotGrid}>
                {(slotsQuery.data ?? [])
                  .filter((sl) => sl.available)
                  .map((slot) => {
                    const isPicked = selectedSlot?.start_datetime === slot.start_datetime;
                    return (
                      <TouchableOpacity
                        key={slot.start_datetime}
                        activeOpacity={0.8}
                        onPress={() => setSlot(slot)}
                        testID={`slot-chip-${slot.start_time}`}
                        style={[
                          styles.slotPill,
                          {
                            backgroundColor: isPicked ? theme.colors.primary : theme.colors.surface,
                            borderColor: isPicked ? theme.colors.primary : theme.colors.outlineVariant,
                          },
                        ]}
                      >
                        <Text
                          variant="titleSmall"
                          style={{
                            fontFamily: fontFamilies.semiBold,
                            color: isPicked ? theme.colors.onPrimary : theme.colors.onSurface,
                          }}
                        >
                          {slot.start_time}
                        </Text>
                      </TouchableOpacity>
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
            elevation={0}
          >
            <Text variant="titleLarge" style={[styles.bold, { color: theme.colors.onSurface }]}>
              {salon?.name}
            </Text>
            {selectedSlot ? (
              <View style={styles.iconLine}>
                <MaterialCommunityIcons
                  name="calendar-clock"
                  size={16}
                  color={theme.colors.onSurfaceVariant}
                />
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {formatDateTime(selectedSlot.start_datetime, locale)} ·{" "}
                  {formatDuration(totals.totalDurationMinutes, locale)}
                </Text>
              </View>
            ) : null}
            <Divider style={{ backgroundColor: theme.colors.outlineVariant }} />
            {selectedServices.map((svc) => (
              <View key={svc.id} style={styles.staffRow}>
                <Text variant="bodyMedium">{svc.name}</Text>
                <Text variant="bodyMedium" style={styles.semi}>
                  {formatPrice(svc.price)}
                </Text>
              </View>
            ))}
            <Divider style={{ backgroundColor: theme.colors.outlineVariant }} />
            <View style={styles.staffRow}>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {t("booking.estimatedTotal")}
              </Text>
              <Text variant="headlineSmall" style={[styles.bold, { color: theme.colors.onSurface }]}>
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
              outlineStyle={styles.inputOutline}
              testID="booking-note-input"
            />
            <View style={[styles.payHint, { backgroundColor: theme.colors.surfaceVariant }]}>
              <MaterialCommunityIcons
                name="cash-multiple"
                size={16}
                color={theme.colors.onSurfaceVariant}
              />
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, flex: 1 }}>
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
          style={[styles.footerBtn, { borderColor: theme.colors.outlineVariant }]}
        >
          {t("common.back")}
        </Button>

        {step < 4 ? (
          <Button
            mode="contained"
            disabled={!canProceed}
            onPress={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
            style={styles.footerBtn}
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
            style={styles.footerBtn}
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
  stepperBox: { paddingHorizontal: 16, paddingVertical: 14, gap: 6, borderBottomWidth: 1 },
  progressTrack: { flexDirection: "row", gap: 6, marginBottom: 4 },
  progressSegment: { flex: 1, height: 3, borderRadius: 2 },
  eyebrow: { fontFamily: fontFamilies.semiBold, letterSpacing: 0.6 },
  body: { padding: 16, paddingBottom: 112 },
  surfaceList: { paddingHorizontal: 14, borderRadius: 16, borderWidth: 1 },
  gap: { gap: 10 },
  bold: { fontFamily: fontFamilies.bold },
  semi: { fontFamily: fontFamilies.semiBold },
  sectionTitle: { marginTop: 6, letterSpacing: 0.5 },
  choiceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
  },
  anyIconBox: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  staffRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  iconLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  dateRow: { flexDirection: "row", gap: 8 },
  dateTile: {
    width: 62,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    gap: 2,
  },
  slotGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  slotPill: {
    minWidth: "30%",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  reviewCard: { padding: 18, borderRadius: 16, borderWidth: 1, gap: 12 },
  inputOutline: { borderRadius: 12 },
  payHint: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  footerBtn: { borderRadius: 12, minWidth: 116 },
});
