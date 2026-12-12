import React from "react";
import { StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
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
    <Surface
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
      elevation={2}
    >
      <View style={[styles.headerBand, { backgroundColor: theme.colors.primary }]}>
        <Text variant="labelSmall" style={styles.headerLabel}>
          {t("booking.confirmationCode").toUpperCase()}
        </Text>
        <Text variant="headlineMedium" style={styles.code}>
          {appointment.confirmation_code}
        </Text>
      </View>

      <View style={styles.body}>
        <View style={styles.badges}>
          <StatusChip status={appointment.status} domain="appointment" />
          <StatusChip status={paymentStatus} domain="payment" />
        </View>

        <Surface
          style={[styles.banner, { backgroundColor: theme.colors.surfaceVariant }]}
          elevation={0}
        >
          <MaterialCommunityIcons
            name={appointment.status === "PENDING" ? "clock-check-outline" : "check-decagram"}
            size={18}
            color={theme.colors.primary}
          />
          <Text variant="bodySmall" style={styles.bannerText}>
            {appointment.status === "PENDING"
              ? t("booking.pendingApprovalBanner")
              : t("booking.confirmedBanner")}
          </Text>
        </Surface>

        <View style={styles.meta}>
          <View style={styles.iconLine}>
            <MaterialCommunityIcons name="storefront-outline" size={16} color={theme.colors.primary} />
            <Text variant="titleMedium" style={styles.bold}>
              {appointment.salon_name}
            </Text>
          </View>
          {appointment.salon_address ? (
            <View style={styles.iconLine}>
              <MaterialCommunityIcons
                name="map-marker-outline"
                size={16}
                color={theme.colors.onSurfaceVariant}
              />
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {appointment.salon_address}
              </Text>
            </View>
          ) : null}
          <View style={styles.iconLine}>
            <MaterialCommunityIcons
              name="calendar-clock"
              size={16}
              color={theme.colors.onSurfaceVariant}
            />
            <Text variant="bodyMedium">
              {formatDateTime(appointment.start_datetime, locale)} ·{" "}
              {formatDuration(appointment.total_duration_minutes, locale)}
            </Text>
          </View>
          {appointment.staff_name ? (
            <View style={styles.iconLine}>
              <MaterialCommunityIcons
                name="account-tie-outline"
                size={16}
                color={theme.colors.onSurfaceVariant}
              />
              <Text variant="bodySmall">
                {t("salon.specialists")}: {appointment.staff_name}
              </Text>
            </View>
          ) : null}
        </View>

        <Divider style={styles.divider} />

        <Text variant="titleSmall" style={styles.bold}>
          {t("booking.itemizedServices")}
        </Text>
        {appointment.services.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <Text variant="bodyMedium" style={styles.serviceName}>
              {item.service_name ?? `Service #${item.service_id}`}
            </Text>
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

        <View style={[styles.payNoteBox, { backgroundColor: theme.colors.secondaryContainer }]}>
          <MaterialCommunityIcons
            name="cash-multiple"
            size={16}
            color={theme.colors.onSecondaryContainer}
          />
          <Text
            variant="bodySmall"
            style={[styles.payNoteText, { color: theme.colors.onSecondaryContainer }]}
          >
            {t("common.payAtSalonNotice")}
          </Text>
        </View>
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: 1 },
  headerBand: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    gap: 4,
  },
  headerLabel: { color: "rgba(255,255,255,0.8)", letterSpacing: 1.2, fontWeight: "700" },
  code: { color: "#FFFFFF", fontWeight: "800", letterSpacing: 1.5 },
  body: { padding: 20, gap: 12 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  bannerText: { flex: 1 },
  meta: { gap: 6 },
  iconLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  bold: { fontWeight: "700" },
  divider: { marginVertical: 4 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  serviceName: { flex: 1 },
  payNoteBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 12,
  },
  payNoteText: { flex: 1, fontWeight: "600" },
});
