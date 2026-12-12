import React, { useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  Portal,
  SegmentedButtons,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { NotificationsBell } from "@/components/NotificationsBell";
import { StatusChip } from "@/components/StatusChip";
import { useNotificationsQuery } from "@/features/notifications/useNotifications";
import { useAuthStore } from "@/store/authStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import type { PaymentMethod } from "@/types/enums";
import type { Appointment } from "@/types/models";
import { formatDateTime, formatPrice } from "@/utils/format";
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
      setSettleTarget(null);
    } catch {
      // Error surfaced via settleMutation.error
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text variant="headlineSmall" style={styles.title}>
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

      <SegmentedButtons
        value={range}
        onValueChange={(v) => setRange(v as ScheduleRange)}
        buttons={[
          { value: "daily", label: t("staff.daily"), testID: "range-daily" },
          { value: "weekly", label: t("staff.weekly"), testID: "range-weekly" },
        ]}
        style={styles.tabs}
      />

      <ErrorBanner message={apiError} onRetry={() => void scheduleQuery.refetch()} />

      {scheduleQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={scheduleQuery.data ?? []}
          keyExtractor={(item) => String(item.id)}
          onRefresh={() => void scheduleQuery.refetch()}
          refreshing={scheduleQuery.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const isPaid = item.payment?.status === "PAID";
            const canSettle =
              !isPaid && item.status !== "CANCELLED" && item.status !== "NO_SHOW";

            return (
              <Card style={styles.card} testID={`staff-appt-${item.id}`}>
                <Card.Content style={styles.cardBody}>
                  <View style={styles.rowBetween}>
                    <Text variant="titleMedium" style={styles.bold}>
                      {item.customer_name ?? `Customer #${item.customer_id}`}
                    </Text>
                    <StatusChip status={item.status} domain="appointment" />
                  </View>

                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {item.confirmation_code} · {formatDateTime(item.start_datetime, locale)}
                  </Text>

                  <Text variant="bodyMedium">
                    {item.services.map((s) => s.service_name).join(", ")}
                  </Text>

                  <View style={styles.rowBetween}>
                    <Text variant="titleSmall" style={styles.bold}>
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
                          onPress={() =>
                            statusMutation.mutate({
                              appointmentId: item.id,
                              status: "CONFIRMED",
                            })
                          }
                          testID={`confirm-appt-${item.id}`}
                        >
                          {t("staff.confirmBooking")}
                        </Button>
                        <Button
                          compact
                          mode="outlined"
                          textColor={theme.colors.error}
                          onPress={() => setDeclineTarget(item)}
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
                          onPress={() =>
                            statusMutation.mutate({
                              appointmentId: item.id,
                              status: "COMPLETED",
                            })
                          }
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
                          testID={`noshow-appt-${item.id}`}
                        >
                          {t("staff.markNoShow")}
                        </Button>
                      </>
                    ) : null}

                    {canSettle ? (
                      <Button
                        compact
                        mode="outlined"
                        onPress={() => setSettleTarget(item)}
                        testID={`settle-payment-appt-${item.id}`}
                      >
                        {t("staff.settlePayment")}
                      </Button>
                    ) : null}
                  </View>
                </Card.Content>
              </Card>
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
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  headerLeft: { flex: 1 },
  title: { fontWeight: "700" },
  tabs: { marginBottom: 12 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 12 },
  card: { marginBottom: 10, borderRadius: 14 },
  cardBody: { gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  bold: { fontWeight: "700" },
  actions: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 4 },
});
