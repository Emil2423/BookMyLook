import React, { useMemo, useState } from "react";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Button,
  Dialog,
  Portal,
  SegmentedButtons,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { AvatarBadge } from "@/components/AvatarBadge";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { MetricTile } from "@/components/MetricTile";
import { NotificationsBell } from "@/components/NotificationsBell";
import { StatusChip } from "@/components/StatusChip";
import { BookingCardSkeleton, FadeSlideIn, ResponsiveContainer } from "@/components/motion";
import { useNotificationsQuery } from "@/features/notifications/useNotifications";
import { useAuthStore } from "@/store/authStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies, shadows } from "@/theme/tokens";
import type { PaymentMethod } from "@/types/enums";
import type { Appointment } from "@/types/models";
import { formatDateTime, formatPrice } from "@/utils/format";
import { triggerSelectionHaptic, triggerSuccessHaptic } from "@/utils/haptics";
import { JoinSalonScreen } from "./JoinSalonScreen";
import { SettlePaymentModal } from "./SettlePaymentModal";
import {
  useStaffScheduleQuery,
  useStaffSettlePaymentMutation,
  useStaffUpdateAppointmentStatusMutation,
} from "./useStaff";

type ScheduleRange = "daily" | "weekly";

function buildBounds(anchorMs: number, range: ScheduleRange): { from: string; to: string } {
  const startOfDay = new Date(anchorMs);
  startOfDay.setHours(0, 0, 0, 0);

  if (range === "daily") {
    const endOfDay = new Date(anchorMs);
    endOfDay.setHours(23, 59, 59, 999);
    const plusEightHours = anchorMs + 8 * 60 * 60 * 1000;
    return {
      from: startOfDay.toISOString(),
      to: new Date(Math.max(endOfDay.getTime(), plusEightHours)).toISOString(),
    };
  }

  return {
    from: new Date(anchorMs - 24 * 60 * 60 * 1000).toISOString(),
    to: new Date(anchorMs + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

export function StaffScheduleScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const locale = usePreferencesStore((s) => s.locale);
  const user = useAuthStore((s) => s.user);
  const staffProfile = user?.staff_profile ?? null;

  const [range, setRange] = useState<ScheduleRange>("daily");
  const [anchorMs] = useState(() => Date.now());
  const [declineTarget, setDeclineTarget] = useState<Appointment | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const [settleTarget, setSettleTarget] = useState<Appointment | null>(null);

  const bounds = useMemo(() => buildBounds(anchorMs, range), [anchorMs, range]);
  const scheduleQuery = useStaffScheduleQuery(staffProfile ? bounds : undefined, Boolean(staffProfile));
  const notificationsQuery = useNotificationsQuery();
  const statusMutation = useStaffUpdateAppointmentStatusMutation();
  const settleMutation = useStaffSettlePaymentMutation();

  if (!staffProfile) {
    return <JoinSalonScreen />;
  }

  const appointments = scheduleQuery.data ?? [];
  const pendingCount = appointments.filter((a) => a.status === "PENDING").length;
  const confirmedCount = appointments.filter((a) => a.status === "CONFIRMED").length;
  const unpaidCount = appointments.filter(
    (a) => a.payment?.status !== "PAID" && a.status !== "CANCELLED" && a.status !== "NO_SHOW",
  ).length;

  const unreadCount = (notificationsQuery.data ?? []).filter((n) => !n.is_read).length;
  const apiError = scheduleQuery.error
    ? normalizeApiError(scheduleQuery.error).message
    : statusMutation.error
      ? normalizeApiError(statusMutation.error).message
      : settleMutation.error
        ? normalizeApiError(settleMutation.error).message
        : null;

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
      void triggerSuccessHaptic();
      setSettleTarget(null);
    } catch {
      // Error surfaced via settleMutation.error
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ResponsiveContainer maxWidth={820} fill style={styles.container}>
        <FadeSlideIn distance={8}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text variant="headlineMedium" style={[styles.title, { color: theme.colors.onSurface }]}>
                {t("tabs.staff.schedule")}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {staffProfile.salon_name ?? ""}
              </Text>
            </View>
            <NotificationsBell
              unreadCount={unreadCount}
              onPress={() => router.push("/(staff)/notifications")}
            />
          </View>
        </FadeSlideIn>

        <View style={styles.kpiRow}>
          <MetricTile
            icon="clock-alert-outline"
            label={t("enums.appointmentStatus.PENDING")}
            value={pendingCount}
            tone="warning"
            index={0}
          />
          <MetricTile
            icon="calendar-check-outline"
            label={t("enums.appointmentStatus.CONFIRMED")}
            value={confirmedCount}
            tone="primary"
            index={1}
          />
          <MetricTile
            icon="cash-clock"
            label={t("enums.paymentStatus.UNPAID")}
            value={unpaidCount}
            tone="secondary"
            index={2}
          />
        </View>

        <SegmentedButtons
          value={range}
          onValueChange={(v) => {
            void triggerSelectionHaptic();
            setRange(v as ScheduleRange);
          }}
          buttons={[
            { value: "daily", label: t("staff.daily"), testID: "range-daily" },
            { value: "weekly", label: t("staff.weekly"), testID: "range-weekly" },
          ]}
          style={styles.tabs}
        />

        <ErrorBanner message={apiError} onRetry={() => void scheduleQuery.refetch()} />

        {scheduleQuery.isLoading ? (
          <ScrollView contentContainerStyle={styles.list}>
            <BookingCardSkeleton />
            <BookingCardSkeleton />
            <BookingCardSkeleton />
          </ScrollView>
        ) : (
          <FlatList
            data={appointments}
            keyExtractor={(item) => String(item.id)}
            onRefresh={() => void scheduleQuery.refetch()}
            refreshing={scheduleQuery.isRefetching}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => {
              const isPaid = item.payment?.status === "PAID";
              const canSettle =
                !isPaid && item.status !== "CANCELLED" && item.status !== "NO_SHOW";
              const customerLabel = item.customer_name ?? `Customer #${item.customer_id}`;

              return (
                <FadeSlideIn delay={Math.min(index * 45, 220)} distance={12}>
                  <Surface
                    style={[
                      styles.card,
                      shadows.card,
                      {
                        backgroundColor: theme.colors.surface,
                        borderColor: theme.colors.outlineVariant,
                      },
                    ]}
                    elevation={0}
                    testID={`staff-appt-${item.id}`}
                  >
                    <View style={styles.rowBetween}>
                      <View style={styles.customerHeader}>
                        <AvatarBadge name={customerLabel} size={38} tone="neutral" />
                        <View style={styles.flex}>
                          <Text variant="titleMedium" style={[styles.semi, { color: theme.colors.onSurface }]}>
                            {customerLabel}
                          </Text>
                          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                            {item.confirmation_code} · {formatDateTime(item.start_datetime, locale)}
                          </Text>
                        </View>
                      </View>
                      <StatusChip status={item.status} domain="appointment" />
                    </View>

                    {item.customer_phone ? (
                      <View style={styles.metaLine}>
                        <MaterialCommunityIcons
                          name="phone-outline"
                          size={14}
                          color={theme.colors.onSurfaceVariant}
                        />
                        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                          {item.customer_phone}
                        </Text>
                      </View>
                    ) : null}

                    <Text variant="bodyMedium">
                      {item.services.map((s) => s.service_name).join(", ")}
                    </Text>

                    <View style={styles.rowBetween}>
                      <Text variant="titleSmall" style={[styles.semi, { color: theme.colors.onSurface }]}>
                        {formatPrice(item.estimated_total_price)}
                      </Text>
                      <StatusChip
                        status={item.payment?.status ?? "UNPAID"}
                        domain="payment"
                      />
                    </View>

                    {item.customer_note ? (
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {item.customer_note}
                      </Text>
                    ) : null}

                    <View style={styles.actions}>
                      {item.status === "PENDING" ? (
                        <>
                          <Button
                            compact
                            mode="contained"
                            onPress={() => {
                              void triggerSuccessHaptic();
                              statusMutation.mutate({
                                appointmentId: item.id,
                                status: "CONFIRMED",
                              });
                            }}
                            style={styles.actionBtn}
                            testID={`confirm-appt-${item.id}`}
                          >
                            {t("staff.confirmBooking")}
                          </Button>
                          <Button
                            compact
                            mode="outlined"
                            textColor={theme.colors.error}
                            onPress={() => setDeclineTarget(item)}
                            style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                            testID={`decline-appt-${item.id}`}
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
                            onPress={() =>
                              statusMutation.mutate({
                                appointmentId: item.id,
                                status: "IN_PROGRESS",
                              })
                            }
                            style={styles.actionBtn}
                            testID={`start-appt-${item.id}`}
                          >
                            {t("staff.startService")}
                          </Button>
                          <Button
                            compact
                            mode="outlined"
                            onPress={() =>
                              statusMutation.mutate({
                                appointmentId: item.id,
                                status: "NO_SHOW",
                              })
                            }
                            style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                            testID={`noshow-appt-${item.id}`}
                          >
                            {t("staff.markNoShow")}
                          </Button>
                          <Button
                            compact
                            mode="text"
                            textColor={theme.colors.error}
                            onPress={() => setDeclineTarget(item)}
                            testID={`decline-appt-${item.id}`}
                          >
                            {t("staff.declineBooking")}
                          </Button>
                        </>
                      ) : null}

                      {item.status === "IN_PROGRESS" ? (
                        <>
                          <Button
                            compact
                            mode="contained"
                            onPress={() => {
                              void triggerSuccessHaptic();
                              statusMutation.mutate({
                                appointmentId: item.id,
                                status: "COMPLETED",
                              });
                            }}
                            style={styles.actionBtn}
                            testID={`complete-appt-${item.id}`}
                          >
                            {t("staff.completeService")}
                          </Button>
                          <Button
                            compact
                            mode="outlined"
                            onPress={() =>
                              statusMutation.mutate({
                                appointmentId: item.id,
                                status: "NO_SHOW",
                              })
                            }
                            style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                            testID={`noshow-appt-${item.id}`}
                          >
                            {t("staff.markNoShow")}
                          </Button>
                        </>
                      ) : null}

                      {canSettle ? (
                        <Button
                          compact
                          icon="cash-register"
                          mode="outlined"
                          onPress={() => setSettleTarget(item)}
                          style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                          testID={`settle-payment-appt-${item.id}`}
                        >
                          {t("staff.settlePayment")}
                        </Button>
                      ) : null}
                    </View>
                  </Surface>
                </FadeSlideIn>
              );
            }}
            ListEmptyComponent={
              <EmptyState icon="calendar-blank-outline" title={t("staff.emptySchedule")} />
            }
          />
        )}
      </ResponsiveContainer>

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
              testID="staff-decline-reason"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeclineTarget(null)}>{t("common.back")}</Button>
            <Button
              loading={statusMutation.isPending}
              onPress={() => void handleConfirmDecline()}
              testID="confirm-staff-decline-dialog"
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
  root: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  headerLeft: { flex: 1 },
  title: { fontFamily: fontFamilies.bold, letterSpacing: -0.4 },
  kpiRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  tabs: { marginBottom: 12 },
  list: { paddingBottom: 24, gap: 10 },
  card: { marginBottom: 10, padding: 14, borderRadius: 18, borderWidth: 1, gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  customerHeader: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  flex: { flex: 1 },
  metaLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  semi: { fontFamily: fontFamilies.semiBold },
  actions: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 4 },
  actionBtn: { borderRadius: 12 },
});
