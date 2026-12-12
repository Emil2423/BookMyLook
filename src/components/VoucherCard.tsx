import React from "react";
import { StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Divider, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies } from "@/theme/tokens";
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
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
    >
      <View style={styles.headerBand}>
        <View style={styles.headerTopRow}>
          <Text variant="labelSmall" style={styles.headerEyebrow}>
            {t("booking.confirmationCode").toUpperCase()}
          </Text>
          <StatusChip status={appointment.status} domain="appointment" />
        </View>
        <Text variant="headlineMedium" style={styles.code}>
          {appointment.confirmation_code}
        </Text>
        <Text variant="bodySmall" style={styles.headerSub}>
          {appointment.salon_name}
          {appointment.salon_address ? ` · ${appointment.salon_address}` : ""}
        </Text>
      </View>

      <View style={styles.body}>
        <View style={styles.badges}>
          <StatusChip status={paymentStatus} domain="payment" />
        </View>

        <View style={[styles.banner, { backgroundColor: theme.colors.surfaceVariant }]}>
          <MaterialCommunityIcons
            name={appointment.status === "PENDING" ? "clock-outline" : "check-circle-outline"}
            size={18}
            color={theme.colors.onSurface}
          />
          <Text variant="bodySmall" style={[styles.bannerText, { color: theme.colors.onSurface }]}>
            {appointment.status === "PENDING"
              ? t("booking.pendingApprovalBanner")
              : t("booking.confirmedBanner")}
          </Text>
        </View>

        <View style={styles.meta}>
          <View style={styles.metaField}>
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t("booking.dateTimeLabel").toUpperCase()}
            </Text>
            <Text variant="titleSmall" style={[styles.semi, { color: theme.colors.onSurface }]}>
              {formatDateTime(appointment.start_datetime, locale)} ·{" "}
              {formatDuration(appointment.total_duration_minutes, locale)}
            </Text>
          </View>

          {appointment.staff_name ? (
            <View style={styles.metaField}>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {t("salon.specialists").toUpperCase()}
              </Text>
              <Text variant="titleSmall" style={[styles.semi, { color: theme.colors.onSurface }]}>
                {appointment.staff_name}
              </Text>
            </View>
          ) : null}
        </View>

        <Divider style={{ backgroundColor: theme.colors.outlineVariant }} />

        <View style={styles.servicesBlock}>
          <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {t("booking.itemizedServices").toUpperCase()}
          </Text>
          {appointment.services.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <Text variant="bodyMedium" style={[styles.serviceName, { color: theme.colors.onSurface }]}>
                {item.service_name ?? `Service #${item.service_id}`}
              </Text>
              <Text variant="bodyMedium" style={[styles.semi, { color: theme.colors.onSurface }]}>
                {formatPrice(item.price_at_booking)}
              </Text>
            </View>
          ))}
        </View>

        <Divider style={{ backgroundColor: theme.colors.outlineVariant }} />

        <View style={styles.itemRow}>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {t("booking.estimatedTotal")}
          </Text>
          <Text variant="headlineSmall" style={[styles.total, { color: theme.colors.onSurface }]}>
            {formatPrice(appointment.estimated_total_price)}
          </Text>
        </View>

        <View
          style={[
            styles.payNoteBox,
            {
              backgroundColor: theme.colors.surfaceVariant,
              borderColor: theme.colors.outlineVariant,
            },
          ]}
        >
          <MaterialCommunityIcons
            name="cash-multiple"
            size={16}
            color={theme.colors.onSurfaceVariant}
          />
          <Text
            variant="bodySmall"
            style={[styles.payNoteText, { color: theme.colors.onSurfaceVariant }]}
          >
            {t("common.payAtSalonNotice")}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  headerBand: {
    backgroundColor: "#0F0F10",
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 6,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  headerEyebrow: {
    color: "#A1A1AA",
    letterSpacing: 1,
    fontFamily: fontFamilies.semiBold,
  },
  code: {
    color: "#FFFFFF",
    fontFamily: fontFamilies.bold,
    letterSpacing: 1.2,
  },
  headerSub: {
    color: "#D4D4D8",
  },
  body: {
    padding: 20,
    gap: 14,
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  bannerText: {
    flex: 1,
  },
  meta: {
    gap: 10,
  },
  metaField: {
    gap: 2,
  },
  servicesBlock: {
    gap: 8,
  },
  semi: {
    fontFamily: fontFamilies.semiBold,
  },
  total: {
    fontFamily: fontFamilies.bold,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  serviceName: {
    flex: 1,
  },
  payNoteBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  payNoteText: {
    flex: 1,
  },
});
