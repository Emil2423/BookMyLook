import React, { useMemo, useState } from "react";
import { FlatList, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Dialog,
  Portal,
  SegmentedButtons,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { AvatarBadge } from "@/components/AvatarBadge";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { SettlePaymentModal } from "@/features/staff/SettlePaymentModal";
import { StatusChip } from "@/components/StatusChip";
import { useAuthStore } from "@/store/authStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies } from "@/theme/tokens";
import type { AppointmentStatus, PaymentMethod } from "@/types/enums";
import type { Appointment } from "@/types/models";
import { formatDateTime, formatPrice, toDateKey } from "@/utils/format";
import {
  useActiveOwnerSalon,
  useAddStaffMutation,
  useOwnerScheduleQuery,
  useOwnerServicesQuery,
  useOwnerSettlePaymentMutation,
  useOwnerUpdateAppointmentStatusMutation,
} from "./useOwner";

type ScheduleRange = "daily" | "weekly";

const STATUS_FILTERS: (AppointmentStatus | "ALL")[] = [
  "ALL",
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

function buildBounds(anchorMs: number, range: ScheduleRange): { from: string; to: string } {
  const anchorDate = new Date(anchorMs);
  if (range === "daily") {
    const dayKey = toDateKey(anchorDate);
    return { from: dayKey, to: dayKey };
  }

  return {
    from: toDateKey(new Date(anchorMs - 24 * 60 * 60 * 1000)),
    to: toDateKey(new Date(anchorMs + 7 * 24 * 60 * 60 * 1000)),
  };
}

export function OwnerCalendarScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const locale = usePreferencesStore((s) => s.locale);
  const user = useAuthStore((s) => s.user);
  const { activeSalon, isSuspended } = useActiveOwnerSalon();
  const salonId = activeSalon?.id ?? null;

  const [range, setRange] = useState<ScheduleRange>("weekly");
  const [anchorMs] = useState(() => Date.now());
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | "ALL">("ALL");
  const [declineTarget, setDeclineTarget] = useState<Appointment | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const [settleTarget, setSettleTarget] = useState<Appointment | null>(null);

  const bounds = useMemo(() => buildBounds(anchorMs, range), [anchorMs, range]);
  const scheduleQuery = useOwnerScheduleQuery(bounds, salonId !== null);
  const servicesQuery = useOwnerServicesQuery(salonId);
  const addStaffMutation = useAddStaffMutation(salonId);
  const statusMutation = useOwnerUpdateAppointmentStatusMutation();
  const settleMutation = useOwnerSettlePaymentMutation();

  const appointments = useMemo(() => {
    return (scheduleQuery.data ?? []).filter((item) => {
      if (salonId !== null && item.salon_id !== salonId) return false;
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      return true;
    });
  }, [scheduleQuery.data, salonId, statusFilter]);

  const scheduleErr = scheduleQuery.error ? normalizeApiError(scheduleQuery.error) : null;
  const needsStylistLink =
    scheduleErr !== null && (scheduleErr.status === 403 || scheduleErr.status === 404);

  const handleSelfAssign = async () => {
    if (!user?.email || salonId === null) return;
    try {
      await addStaffMutation.mutateAsync({
        email: user.email,
        service_ids: (servicesQuery.data ?? []).map((s) => s.id),
      });
      await scheduleQuery.refetch();
    } catch {
      // Surfaced via addStaffMutation.error
    }
  };

  const handleConfirmDecline = async () => {
    if (!declineTarget) return;
    try {
      await statusMutation.mutateAsync({
        appointmentId: declineTarget.id,
        status: "CANCELLED",
        reason: declineReason.trim() || undefined,
      });
      setDeclineTarget(null);
      setDeclineReason("");
    } catch {
      // Error surfaced inside dialog and ErrorBanner
    }
  };

  const handleConfirmSettle = async (method: PaymentMethod) => {
    if (!settleTarget) return;
    try {
      await settleMutation.mutateAsync({ appointmentId: settleTarget.id, method });
      setSettleTarget(null);
    } catch {
      // Error surfaced via settleMutation.error
    }
  };

  const apiErr =
    scheduleErr && !needsStylistLink
      ? scheduleErr.message
      : addStaffMutation.error
        ? normalizeApiError(addStaffMutation.error).message
        : statusMutation.error
          ? normalizeApiError(statusMutation.error).message
          : settleMutation.error
            ? normalizeApiError(settleMutation.error).message
            : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onSurface }]}>
        {t("tabs.owner.calendar")}
      </Text>

      {isSuspended ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: theme.colors.errorContainer, borderColor: theme.colors.outlineVariant },
          ]}
        >
          <Text variant="bodySmall" style={{ color: theme.colors.onErrorContainer }}>
            {t("owner.suspendedLockBanner")}
          </Text>
        </View>
      ) : null}

      <SegmentedButtons
        value={range}
        onValueChange={(v) => setRange(v as ScheduleRange)}
        buttons={[
          { value: "daily", label: t("staff.daily"), testID: "owner-range-daily" },
          { value: "weekly", label: t("staff.weekly"), testID: "owner-range-weekly" },
        ]}
        style={styles.rangeTabs}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterStrip}
        contentContainerStyle={styles.chipRow}
      >
        {STATUS_FILTERS.map((st) => {
          const active = statusFilter === st;
          return (
            <TouchableOpacity
              key={st}
              activeOpacity={0.8}
              onPress={() => setStatusFilter(st)}
              testID={`owner-status-filter-${st}`}
              style={[
                styles.filterPill,
                active
                  ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                  : { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
              ]}
            >
              <Text
                variant="labelMedium"
                style={{ color: active ? theme.colors.onPrimary : theme.colors.onSurfaceVariant }}
              >
                {st === "ALL" ? t("common.all") : t(`enums.appointmentStatus.${st}`)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ErrorBanner message={apiErr} onRetry={() => void scheduleQuery.refetch()} />

      {salonId === null ? (
        <EmptyState
          icon="store-outline"
          title={t("owner.emptySalonTitle")}
          subtitle={t("owner.emptySalonSubtitle")}
        />
      ) : scheduleQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : needsStylistLink ? (
        <Surface
          style={[
            styles.onboardingCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
          ]}
          elevation={0}
          testID="owner-calendar-self-assign-card"
        >
          <EmptyState
            icon="account-check-outline"
            title={t("owner.calendarSelfAssignTitle")}
            subtitle={t("owner.calendarSelfAssignSubtitle")}
          />
          <Button
            mode="contained"
            disabled={isSuspended || !user?.email || addStaffMutation.isPending}
            loading={addStaffMutation.isPending}
            onPress={() => void handleSelfAssign()}
            style={styles.actionBtn}
            testID="owner-self-assign-btn"
          >
            {t("owner.linkMyselfAsStylist")}
          </Button>
        </Surface>
      ) : (
        <FlatList
          data={appointments}
          keyExtractor={(item) => String(item.id)}
          onRefresh={() => void scheduleQuery.refetch()}
          refreshing={scheduleQuery.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const isPaid = item.payment?.status === "PAID";
            const canSettle =
              !isPaid &&
              (item.status === "CONFIRMED" ||
                item.status === "IN_PROGRESS" ||
                item.status === "COMPLETED");
            const customerName = item.customer_name ?? `Customer #${item.customer_id}`;

            return (
              <Surface
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.outlineVariant,
                  },
                ]}
                elevation={0}
                testID={`owner-appt-${item.id}`}
              >
                <View style={styles.rowBetween}>
                  <AvatarBadge name={customerName} size={34} tone="neutral" />
                  <Text variant="titleMedium" style={[styles.semi, { flex: 1 }]}>
                    {customerName}
                  </Text>
                  <StatusChip status={item.status} domain="appointment" />
                </View>

                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {item.confirmation_code} · {item.staff_name ?? ""} ·{" "}
                  {formatDateTime(item.start_datetime, locale)}
                </Text>

                <Text variant="bodyMedium">
                  {item.services.map((s) => s.service_name).join(", ")}
                </Text>

                <View style={styles.rowBetween}>
                  <Text variant="titleSmall" style={styles.semi}>
                    {formatPrice(item.estimated_total_price)}
                  </Text>
                  <StatusChip status={item.payment?.status ?? "UNPAID"} domain="payment" />
                </View>

                <View style={styles.actions}>
                  {item.status === "PENDING" ? (
                    <>
                      <Button
                        compact
                        mode="contained"
                        disabled={isSuspended}
                        onPress={() =>
                          statusMutation.mutate({
                            appointmentId: item.id,
                            status: "CONFIRMED",
                          })
                        }
                        style={styles.actionBtn}
                        testID={`owner-confirm-appt-${item.id}`}
                      >
                        {t("staff.confirmBooking")}
                      </Button>
                      <Button
                        compact
                        mode="outlined"
                        disabled={isSuspended}
                        textColor={theme.colors.error}
                        onPress={() => setDeclineTarget(item)}
                        style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                        testID={`owner-decline-appt-${item.id}`}
                      >
                        {t("staff.declineBooking")}
                      </Button>
                    </>
                  ) : null}

                  {item.status === "CONFIRMED" ? (
                    <>
                      <Button
                        compact
                        mode="contained"
                        disabled={isSuspended}
                        onPress={() =>
                          statusMutation.mutate({
                            appointmentId: item.id,
                            status: "IN_PROGRESS",
                          })
                        }
                        style={styles.actionBtn}
                        testID={`owner-start-appt-${item.id}`}
                      >
                        {t("staff.startService")}
                      </Button>
                      <Button
                        compact
                        mode="outlined"
                        disabled={isSuspended}
                        onPress={() =>
                          statusMutation.mutate({
                            appointmentId: item.id,
                            status: "COMPLETED",
                          })
                        }
                        style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                        testID={`owner-complete-appt-${item.id}`}
                      >
                        {t("staff.completeService")}
                      </Button>
                      <Button
                        compact
                        mode="outlined"
                        disabled={isSuspended}
                        onPress={() =>
                          statusMutation.mutate({
                            appointmentId: item.id,
                            status: "NO_SHOW",
                          })
                        }
                        style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                        testID={`owner-noshow-appt-${item.id}`}
                      >
                        {t("staff.markNoShow")}
                      </Button>
                    </>
                  ) : null}

                  {item.status === "IN_PROGRESS" ? (
                    <>
                      <Button
                        compact
                        mode="contained"
                        disabled={isSuspended}
                        onPress={() =>
                          statusMutation.mutate({
                            appointmentId: item.id,
                            status: "COMPLETED",
                          })
                        }
                        style={styles.actionBtn}
                        testID={`owner-complete-appt-${item.id}`}
                      >
                        {t("staff.completeService")}
                      </Button>
                      <Button
                        compact
                        mode="outlined"
                        disabled={isSuspended}
                        onPress={() =>
                          statusMutation.mutate({
                            appointmentId: item.id,
                            status: "NO_SHOW",
                          })
                        }
                        style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                        testID={`owner-noshow-appt-${item.id}`}
                      >
                        {t("staff.markNoShow")}
                      </Button>
                    </>
                  ) : null}

                  {canSettle ? (
                    <Button
                      compact
                      mode="outlined"
                      disabled={isSuspended}
                      onPress={() => setSettleTarget(item)}
                      style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                      testID={`owner-settle-appt-${item.id}`}
                    >
                      {t("staff.settlePayment")}
                    </Button>
                  ) : null}
                </View>
              </Surface>
            );
          }}
          ListEmptyComponent={<EmptyState title={t("staff.emptySchedule")} />}
        />
      )}

      <Portal>
        <Dialog visible={Boolean(declineTarget)} onDismiss={() => setDeclineTarget(null)}>
          <Dialog.Title>{t("staff.declineBooking")}</Dialog.Title>
          <Dialog.Content>
            {statusMutation.error ? (
              <ErrorBanner message={normalizeApiError(statusMutation.error).message} />
            ) : null}
            <TextInput
              label={t("bookings.cancellationReason")}
              value={declineReason}
              onChangeText={setDeclineReason}
              mode="outlined"
              testID="owner-decline-reason"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeclineTarget(null)}>{t("common.back")}</Button>
            <Button
              loading={statusMutation.isPending}
              onPress={() => void handleConfirmDecline()}
              testID="confirm-owner-decline-dialog"
            >
              {t("staff.declineBooking")}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <SettlePaymentModal
        visible={Boolean(settleTarget)}
        amount={settleTarget?.estimated_total_price ?? 0}
        loading={settleMutation.isPending}
        onDismiss={() => setSettleTarget(null)}
        onConfirm={(method) => void handleConfirmSettle(method)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.4, marginBottom: 8 },
  semi: { fontFamily: fontFamilies.semiBold },
  banner: { padding: 10, borderRadius: 12, borderWidth: 1, marginBottom: 8 },
  rangeTabs: { marginBottom: 8 },
  filterStrip: { maxHeight: 40, minHeight: 38, flexGrow: 0, flexShrink: 0, marginBottom: 8 },
  chipRow: { gap: 8, alignItems: "center" },
  filterPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  onboardingCard: { padding: 20, borderRadius: 16, borderWidth: 1, alignItems: "center", gap: 12 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { marginBottom: 8, padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  actions: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 4 },
  actionBtn: { borderRadius: 10 },
});
