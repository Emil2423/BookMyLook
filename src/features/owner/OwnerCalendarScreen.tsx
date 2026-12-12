import React, { useState } from "react";
import { FlatList, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Dialog,
  Portal,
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
import { SettlePaymentModal } from "@/components/SettlePaymentModal";
import { StatusChip } from "@/components/StatusChip";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies } from "@/theme/tokens";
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterStrip}
        contentContainerStyle={styles.chipRow}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setStaffFilter(null)}
          testID="owner-staff-filter-ALL"
          style={[
            styles.filterPill,
            staffFilter === null
              ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
              : { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
          ]}
        >
          <Text
            variant="labelMedium"
            style={{ color: staffFilter === null ? theme.colors.onPrimary : theme.colors.onSurfaceVariant }}
          >
            {t("common.all")}
          </Text>
        </TouchableOpacity>
        {(staffQuery.data ?? []).map((sp) => {
          const active = staffFilter === sp.id;
          return (
            <TouchableOpacity
              key={sp.id}
              activeOpacity={0.8}
              onPress={() => setStaffFilter(sp.id)}
              testID={`owner-staff-filter-${sp.id}`}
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
                {sp.full_name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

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
                            status: "NO_SHOW",
                          })
                        }
                        style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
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
                      style={styles.actionBtn}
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
  filterStrip: { maxHeight: 40, minHeight: 38, flexGrow: 0, flexShrink: 0, marginBottom: 8 },
  chipRow: { gap: 8, alignItems: "center" },
  filterPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { marginBottom: 8, padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  actions: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 4 },
  actionBtn: { borderRadius: 10 },
});
