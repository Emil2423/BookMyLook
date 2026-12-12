import React, { useMemo, useState } from "react";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQueries } from "@tanstack/react-query";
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
import { reviewsApi } from "@/api/reviews";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { StatusChip } from "@/components/StatusChip";
import { BookingCardSkeleton, FadeSlideIn, ResponsiveContainer } from "@/components/motion";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies, getStatusBadgeTone, shadows } from "@/theme/tokens";
import type { Appointment } from "@/types/models";
import { canModifyAppointment } from "@/utils/booking";
import { formatDateTime, formatPrice } from "@/utils/format";
import { triggerSelectionHaptic, triggerWarningHaptic } from "@/utils/haptics";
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

  const completedSalonIds = useMemo(() => {
    const ids = new Set<number>();
    for (const appt of query.data ?? []) {
      if (appt.status === "COMPLETED") {
        ids.add(appt.salon_id);
      }
    }
    return Array.from(ids).sort((a, b) => a - b);
  }, [query.data]);

  const reviewQueries = useQueries({
    queries: completedSalonIds.map((salonId) => ({
      queryKey: ["salon", salonId, "reviews"] as const,
      queryFn: () => reviewsApi.listBySalon(salonId),
      enabled: salonId > 0,
    })),
  });

  const reviewedAppointmentIds = new Set<number>();
  for (const rq of reviewQueries) {
    for (const rev of rq.data ?? []) {
      reviewedAppointmentIds.add(rev.appointment_id);
    }
  }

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
      void triggerWarningHaptic();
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
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ResponsiveContainer maxWidth={720} fill style={styles.container}>
        <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onSurface }]}>
          {t("bookings.title")}
        </Text>

        <SegmentedButtons
          value={tab}
          onValueChange={(v) => {
            void triggerSelectionHaptic();
            setTab(v as BookingTab);
          }}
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
          <ScrollView contentContainerStyle={styles.list}>
            <BookingCardSkeleton />
            <BookingCardSkeleton />
            <BookingCardSkeleton />
          </ScrollView>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.id)}
            onRefresh={() => void query.refetch()}
            refreshing={query.isRefetching}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => {
              const modifiable =
                ["PENDING", "CONFIRMED"].includes(item.status) &&
                canModifyAppointment(item.start_datetime);
              const showCutoffNotice =
                ["PENDING", "CONFIRMED"].includes(item.status) && !modifiable;
              const isReviewed = Boolean(item.has_review) || reviewedAppointmentIds.has(item.id);
              const canReview = item.status === "COMPLETED" && !isReviewed;
              const statusTone = getStatusBadgeTone(item.status, theme.dark);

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
                    testID={`booking-card-${item.id}`}
                  >
                    <View style={[styles.accentStripe, { backgroundColor: statusTone.text }]} />
                    <View style={styles.cardInner}>
                      <View style={styles.rowBetween}>
                        <Text
                          variant="titleMedium"
                          style={[styles.semi, styles.flex, { color: theme.colors.onSurface }]}
                        >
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
                        <Text style={[styles.semi, { color: theme.colors.onSurface }]}>
                          {formatPrice(item.estimated_total_price)}
                        </Text>
                      </Text>

                      {showCutoffNotice ? (
                        <View
                          style={[
                            styles.cutoffPill,
                            {
                              backgroundColor: theme.colors.errorContainer,
                              borderColor: theme.colors.outlineVariant,
                            },
                          ]}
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
                        </View>
                      ) : null}

                      <View style={styles.actions}>
                        <Button
                          compact
                          mode="outlined"
                          onPress={() => router.push(`/(customer)/voucher/${item.id}`)}
                          style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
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
                              style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                              testID={`reschedule-appt-${item.id}`}
                            >
                              {t("bookings.reschedule")}
                            </Button>
                            <Button
                              compact
                              mode="outlined"
                              disabled={!modifiable}
                              onPress={() => setCancelTarget(item)}
                              style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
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
                            style={styles.actionBtn}
                            testID={`leave-review-${item.id}`}
                          >
                            {t("bookings.leaveReview")}
                          </Button>
                        ) : null}

                        {item.status === "COMPLETED" && isReviewed ? (
                          <Text variant="labelMedium" style={[styles.semi, { color: theme.colors.onSurface }]}>
                            ✓ {t("bookings.reviewedBadge")}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </Surface>
                </FadeSlideIn>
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
      </ResponsiveContainer>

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
  root: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.4, marginBottom: 12 },
  tabs: { marginBottom: 12 },
  list: { paddingBottom: 24, gap: 10 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    flexDirection: "row",
    marginBottom: 10,
  },
  accentStripe: { width: 4 },
  cardInner: { flex: 1, padding: 14, gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  metaLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  semi: { fontFamily: fontFamilies.semiBold },
  cutoffPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4 },
  actionBtn: { borderRadius: 12 },
});
