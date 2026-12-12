import React, { useState } from "react";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  Dialog,
  Portal,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { AvatarBadge } from "@/components/AvatarBadge";
import { SettlePaymentModal } from "@/components/SettlePaymentModal";
import { StatusChip } from "@/components/StatusChip";
import { usePreferencesStore } from "@/store/preferencesStore";
import { getStatusBadgeTone } from "@/theme/tokens";
import type { AppointmentStatus, PaymentMethod } from "@/types/enums";
import type { Appointment } from "@/types/models";
import { formatDateTime, formatPrice } from "@/utils/format";
import {
  useActiveOwnerSalon,
  useOwnerAppointmentsQuery,
  useOwnerSettlePaymentMutation,
  useOwnerStaffQuery,
  useOwnerUpdateAppointmentStatusMutation,
} from "./useOwner";

const STATUS_FILTERS: (AppointmentStatus | "ALL")[] = [
  "ALL",
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

export function OwnerCalendarScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const locale = usePreferencesStore((s) => s.locale);
  const { activeSalon, isSuspended } = useActiveOwnerSalon();
  const salonId = activeSalon?.id ?? null;

  const [staffFilter, setStaffFilter] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | "ALL">("ALL");
  const [declineTarget, setDeclineTarget] = useState<Appointment | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const [settleTarget, setSettleTarget] = useState<Appointment | null>(null);

  const staffQuery = useOwnerStaffQuery(salonId);
  const apptsQuery = useOwnerAppointmentsQuery(salonId, {
    staff_id: staffFilter ?? undefined,
    status: statusFilter,
  });
  const statusMutation = useOwnerUpdateAppointmentStatusMutation(salonId);
  const settleMutation = useOwnerSettlePaymentMutation(salonId);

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

  const apiErr = apptsQuery.error
    ? normalizeApiError(apptsQuery.error).message
    : statusMutation.error
      ? normalizeApiError(statusMutation.error).message
      : settleMutation.error
        ? normalizeApiError(settleMutation.error).message
        : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text variant="headlineSmall" style={styles.title}>
        {t("tabs.owner.calendar")}
      </Text>

      {isSuspended ? (
        <Surface
          style={[styles.banner, { backgroundColor: theme.colors.errorContainer }]}
          elevation={0}
        >
          <Text variant="bodySmall" style={{ color: theme.colors.onErrorContainer }}>
            {t("owner.suspendedLockBanner")}
          </Text>
        </Surface>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterStrip}
        contentContainerStyle={styles.chipRow}
      >
        <Chip
          selected={staffFilter === null}
          onPress={() => setStaffFilter(null)}
          testID="owner-staff-filter-ALL"
        >
          {t("common.all")}
        </Chip>
        {(staffQuery.data ?? []).map((sp) => (
          <Chip
            key={sp.id}
            selected={staffFilter === sp.id}
            onPress={() => setStaffFilter(sp.id)}
            testID={`owner-staff-filter-${sp.id}`}
          >
            {sp.full_name}
          </Chip>
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterStrip}
        contentContainerStyle={styles.chipRow}
      >
        {STATUS_FILTERS.map((st) => (
          <Chip
            key={st}
            selected={statusFilter === st}
            onPress={() => setStatusFilter(st)}
            testID={`owner-status-filter-${st}`}
          >
            {st === "ALL" ? t("common.all") : t(`enums.appointmentStatus.${st}`)}
          </Chip>
        ))}
      </ScrollView>

      <ErrorBanner message={apiErr} onRetry={() => void apptsQuery.refetch()} />

      {apptsQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={apptsQuery.data ?? []}
          keyExtractor={(item) => String(item.id)}
          onRefresh={() => void apptsQuery.refetch()}
          refreshing={apptsQuery.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const isPaid = item.payment?.status === "PAID";
            const canSettle =
              !isPaid && item.status !== "CANCELLED" && item.status !== "NO_SHOW";
            const customerName = item.customer_name ?? `Customer #${item.customer_id}`;
            const accent = getStatusBadgeTone(item.status, theme.dark).text;

            return (
              <Card
                style={[styles.card, { borderLeftWidth: 4, borderLeftColor: accent }]}
                testID={`owner-appt-${item.id}`}
              >
                <Card.Content style={styles.cardBody}>
                  <View style={styles.rowBetween}>
                    <AvatarBadge name={customerName} size={34} tone="neutral" />
                    <Text variant="titleMedium" style={[styles.title, { flex: 1 }]}>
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
                    <Text variant="titleSmall" style={styles.title}>
                      {formatPrice(item.estimated_total_price)}
                    </Text>
                    <StatusChip
                      status={item.payment?.status ?? "UNPAID"}
                      domain="payment"
                    />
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
                              status: "NO_SHOW",
                            })
                          }
                          testID={`owner-noshow-appt-${item.id}`}
                        >
                          {t("staff.markNoShow")}
                        </Button>
                        <Button
                          compact
                          mode="text"
                          disabled={isSuspended}
                          textColor={theme.colors.error}
                          onPress={() => setDeclineTarget(item)}
                          testID={`owner-decline-appt-${item.id}`}
                        >
                          {t("bookings.cancelBooking")}
                        </Button>
                      </>
                    ) : null}

                    {item.status === "IN_PROGRESS" ? (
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
                        testID={`owner-complete-appt-${item.id}`}
                      >
                        {t("staff.completeService")}
                      </Button>
                    ) : null}

                    {canSettle ? (
                      <Button
                        compact
                        mode="outlined"
                        disabled={isSuspended}
                        onPress={() => setSettleTarget(item)}
                        testID={`owner-settle-appt-${item.id}`}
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
  title: { fontWeight: "700", marginBottom: 6 },
  banner: { padding: 10, borderRadius: 10, marginBottom: 8 },
  filterStrip: { maxHeight: 42, marginBottom: 6 },
  chipRow: { gap: 8, alignItems: "center" },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { marginBottom: 8, borderRadius: 14 },
  cardBody: { gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  actions: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 4 },
});
