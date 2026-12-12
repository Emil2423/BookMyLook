import React from "react";
import { StyleSheet, View } from "react-native";
import { Divider, Surface, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { usePreferencesStore } from "@/store/preferencesStore";
import type { Appointment } from "@/types/models";
import { formatDateTime, formatDuration, formatPrice } from "@/utils/format";
import { StatusChip } from "./StatusChip";

interface VoucherCardProps {
  appointment: Appointment;
}

export function VoucherCard({ appointment }: VoucherCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const locale = usePreferencesStore((s) => s.locale);

  const paymentStatus = appointment.payment?.status ?? "UNPAID";

  return (
    <Surface style={styles.card} elevation={2}>
      <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {t("booking.confirmationCode")}
      </Text>
      <Text variant="headlineMedium" style={[styles.code, { color: theme.colors.primary }]}>
        {appointment.confirmation_code}
      </Text>

      <View style={styles.badges}>
        <StatusChip status={appointment.status} domain="appointment" />
        <StatusChip status={paymentStatus} domain="payment" />
      </View>

      <Surface style={[styles.banner, { backgroundColor: theme.colors.surfaceVariant }]} elevation={0}>
        <Text variant="bodySmall">
          {appointment.status === "PENDING"
            ? t("booking.pendingApprovalBanner")
            : t("booking.confirmedBanner")}
        </Text>
      </Surface>

      <View style={styles.meta}>
        <Text variant="titleMedium" style={styles.bold}>
          {appointment.salon_name}
        </Text>
        {appointment.salon_address ? (
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {appointment.salon_address}
          </Text>
        ) : null}
        <Text variant="bodyMedium">
          {formatDateTime(appointment.start_datetime, locale)} ·{" "}
          {formatDuration(appointment.total_duration_minutes, locale)}
        </Text>
        {appointment.staff_name ? (
          <Text variant="bodySmall">
            {t("salon.specialists")}: {appointment.staff_name}
          </Text>
        ) : null}
      </View>

      <Divider style={styles.divider} />

      <Text variant="titleSmall" style={styles.bold}>
        {t("booking.itemizedServices")}
      </Text>
      {appointment.services.map((item) => (
        <View key={item.id} style={styles.itemRow}>
          <Text variant="bodyMedium">{item.service_name ?? `Service #${item.service_id}`}</Text>
          <Text variant="bodyMedium" style={styles.bold}>
            {formatPrice(item.price_at_booking)}
          </Text>
        </View>
      ))}

      <Divider style={styles.divider} />

      <View style={styles.itemRow}>
        <Text variant="titleMedium" style={styles.bold}>
          {t("booking.estimatedTotal")}
        </Text>
        <Text variant="titleLarge" style={[styles.bold, { color: theme.colors.primary }]}>
          {formatPrice(appointment.estimated_total_price)}
        </Text>
      </View>

      <Text variant="bodySmall" style={[styles.payNote, { color: theme.colors.onSurfaceVariant }]}>
        {t("common.payAtSalonNotice")}
      </Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: { padding: 20, borderRadius: 16, gap: 10 },
  code: { fontWeight: "800", letterSpacing: 1 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  banner: { padding: 10, borderRadius: 10 },
  meta: { gap: 4 },
  bold: { fontWeight: "700" },
  divider: { marginVertical: 4 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  payNote: { marginTop: 4 },
});
