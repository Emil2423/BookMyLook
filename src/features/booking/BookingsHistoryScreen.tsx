import React, { useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Button,
  Card,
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
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { StatusChip } from "@/components/StatusChip";
import { normalizeApiError } from "@/api/errors";
import { usePreferencesStore } from "@/store/preferencesStore";
import { getStatusBadgeTone } from "@/theme/tokens";
import type { Appointment } from "@/types/models";
import { canModifyAppointment } from "@/utils/booking";
import { formatDateTime, formatPrice } from "@/utils/format";
import { RescheduleModal } from "./RescheduleModal";
import { ReviewModal } from "./ReviewModal";
import { useCancelAppointmentMutation, useCustomerAppointmentsQuery } from "./useBooking";

type BookingTab = "UPCOMING" | "COMPLETED" | "CANCELLED";

export function BookingsHistoryScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const locale = usePreferencesStore((s) => s.locale);

  const [tab, setTab] = useState<BookingTab>("UPCOMING");
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [reviewTarget, setReviewTarget] = useState<Appointment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const query = useCustomerAppointmentsQuery();
  const cancelMutation = useCancelAppointmentMutation();

  const filtered = useMemo(() => {
    const items = query.data ?? [];
    if (tab === "UPCOMING") {
      return items.filter((a) => ["PENDING", "CONFIRMED", "IN_PROGRESS"].includes(a.status));
    }
    if (tab === "COMPLETED") {
      return items.filter((a) => a.status === "COMPLETED");
    }
    return items.filter((a) => ["CANCELLED", "NO_SHOW"].includes(a.status));
  }, [query.data, tab]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelMutation.mutateAsync({
        appointmentId: cancelTarget.id,
        reason: cancelReason.trim() || undefined,
      });
      setCancelTarget(null);
      setCancelReason("");
    } catch {
      // Error surfaced via cancelMutation.error inside dialog and ErrorBanner
    }
  };

  const apiErr = query.error
    ? normalizeApiError(query.error).message
    : cancelMutation.error
      ? normalizeApiError(cancelMutation.error).message
      : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text variant="headlineSmall" style={styles.heading}>
        {t("bookings.title")}
      </Text>

      <SegmentedButtons
        value={tab}
        onValueChange={(v) => setTab(v as BookingTab)}
        buttons={[
          {
            value: "UPCOMING",
            label: t("bookings.upcoming"),
            testID: "bookings-tab-UPCOMING",
          },
          {
            value: "COMPLETED",
            label: t("bookings.completed"),
            testID: "bookings-tab-COMPLETED",
          },
          {
            value: "CANCELLED",
            label: t("bookings.cancelled"),
            testID: "bookings-tab-CANCELLED",
          },
        ]}
        style={styles.tabs}
      />

      <ErrorBanner message={apiErr} onRetry={() => void query.refetch()} />

      {query.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          onRefresh={() => void query.refetch()}
          refreshing={query.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const modifiable =
              ["PENDING", "CONFIRMED"].includes(item.status) &&
              canModifyAppointment(item.start_datetime);
            const showCutoffNotice =
              ["PENDING", "CONFIRMED"].includes(item.status) && !modifiable;
            const canReview = item.status === "COMPLETED" && !item.has_review;
            const accentColor = getStatusBadgeTone(item.status, theme.dark).text;

            return (
              <Card
                style={[styles.card, { borderLeftColor: accentColor }]}
                testID={`booking-card-${item.id}`}
              >
                <Card.Content style={styles.cardContent}>
                  <View style={styles.rowBetween}>
                    <Text variant="titleMedium" style={[styles.bold, styles.flex]}>
                      {item.salon_name}
                    </Text>
                    <StatusChip status={item.status} />
                  </View>

                  <View style={styles.metaLine}>
                    <MaterialCommunityIcons
                      name="calendar-clock"
                      size={15}
                      color={theme.colors.onSurfaceVariant}
                    />
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {item.confirmation_code} · {formatDateTime(item.start_datetime, locale)}
                    </Text>
                  </View>

                  <Text variant="bodyMedium">
                    {item.services.map((s) => s.service_name).join(", ")} ·{" "}
                    <Text style={[styles.bold, { color: theme.colors.primary }]}>
                      {formatPrice(item.estimated_total_price)}
                    </Text>
                  </Text>

                  {showCutoffNotice ? (
                    <Surface
                      style={[
                        styles.cutoffPill,
                        { backgroundColor: theme.colors.errorContainer },
                      ]}
                      elevation={0}
                    >
                      <MaterialCommunityIcons
                        name="clock-alert-outline"
                        size={15}
                        color={theme.colors.onErrorContainer}
                      />
                      <Text
                        variant="bodySmall"
                        style={{ color: theme.colors.onErrorContainer, flex: 1 }}
                      >
                        {t("bookings.cutoffNotice")}
                      </Text>
                    </Surface>
                  ) : null}

                  <View style={styles.actions}>
                    <Button
                      compact
                      icon="ticket-confirmation-outline"
                      mode="outlined"
                      onPress={() => router.push(`/(customer)/voucher/${item.id}`)}
                    >
                      {t("booking.viewVoucher")}
                    </Button>

                    {["PENDING", "CONFIRMED"].includes(item.status) ? (
                      <>
                        <Button
                          compact
                          mode="outlined"
                          disabled={!modifiable}
                          onPress={() => setRescheduleTarget(item)}
                          testID={`reschedule-appt-${item.id}`}
                        >
                          {t("bookings.reschedule")}
                        </Button>
                        <Button
                          compact
                          mode="outlined"
                          disabled={!modifiable}
                          onPress={() => setCancelTarget(item)}
                          testID={`cancel-appt-${item.id}`}
                        >
                          {t("bookings.cancelBooking")}
                        </Button>
                      </>
                    ) : null}

                    {canReview ? (
                      <Button
                        compact
                        icon="star-outline"
                        mode="contained"
                        onPress={() => setReviewTarget(item)}
                        testID={`leave-review-${item.id}`}
                      >
                        {t("bookings.leaveReview")}
                      </Button>
                    ) : null}

                    {item.status === "COMPLETED" && item.has_review ? (
                      <Text variant="labelMedium" style={{ color: theme.colors.primary, fontWeight: "700" }}>
                        ✓ {t("bookings.reviewedBadge")}
                      </Text>
                    ) : null}
                  </View>
                </Card.Content>
              </Card>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={
                tab === "UPCOMING"
                  ? "calendar-blank-outline"
                  : tab === "COMPLETED"
                    ? "check-decagram-outline"
                    : "calendar-remove-outline"
              }
              title={
                tab === "UPCOMING"
                  ? t("bookings.emptyUpcoming")
                  : tab === "COMPLETED"
                    ? t("bookings.emptyCompleted")
                    : t("bookings.emptyCancelled")
              }
            />
          }
        />
      )}

      <RescheduleModal appointment={rescheduleTarget} onDismiss={() => setRescheduleTarget(null)} />
      <ReviewModal appointment={reviewTarget} onDismiss={() => setReviewTarget(null)} />

      <Portal>
        <Dialog visible={Boolean(cancelTarget)} onDismiss={() => setCancelTarget(null)}>
          <Dialog.Title>{t("bookings.cancelConfirm")}</Dialog.Title>
          <Dialog.Content>
            {cancelMutation.error ? (
              <ErrorBanner message={normalizeApiError(cancelMutation.error).message} />
            ) : null}
            <TextInput
              label={t("bookings.cancellationReason")}
              value={cancelReason}
              onChangeText={setCancelReason}
              mode="outlined"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCancelTarget(null)}>{t("common.back")}</Button>
            <Button
              mode="contained"
              loading={cancelMutation.isPending}
              onPress={() => void handleConfirmCancel()}
              testID="confirm-cancel-dialog"
            >
              {t("bookings.cancelBooking")}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  heading: { fontWeight: "800", marginBottom: 12 },
  tabs: { marginBottom: 12 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { marginBottom: 10, borderRadius: 16, borderLeftWidth: 4 },
  cardContent: { gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  metaLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  bold: { fontWeight: "700" },
  cutoffPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4 },
});
