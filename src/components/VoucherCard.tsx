import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Divider, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { FadeSlideIn, IS_TEST_ENV, ScalePressable, USE_NATIVE_DRIVER } from "@/components/motion";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies, shadows } from "@/theme/tokens";
import type { Appointment } from "@/types/models";
import { formatDateTime, formatDuration, formatPrice } from "@/utils/format";
import { triggerSuccessHaptic } from "@/utils/haptics";
import { StatusChip } from "./StatusChip";

interface VoucherCardProps {
  appointment: Appointment;
}

export function VoucherCard({ appointment }: VoucherCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const locale = usePreferencesStore((s) => s.locale);
  const paymentStatus = appointment.payment?.status ?? "UNPAID";

  const [copied, setCopied] = useState(false);
  const [sheenX] = useState(() => new Animated.Value(-220));
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (IS_TEST_ENV) return;
    sheenX.setValue(-220);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sheenX, {
          toValue: 440,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(2400),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [sheenX]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyCode = async () => {
    await Clipboard.setStringAsync(appointment.confirmation_code);
    void triggerSuccessHaptic();
    setCopied(true);
    if (!IS_TEST_ENV) {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <FadeSlideIn distance={16} duration={340}>
      <View
        style={[
          styles.card,
          shadows.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      >
        <LinearGradient
          colors={["#141418", "#221F26", "#0F0F12"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerBand}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.sheenOverlay,
              {
                transform: [{ translateX: sheenX }, { rotate: "18deg" }],
              },
            ]}
          >
            <LinearGradient
              colors={["transparent", "rgba(255,255,255,0.08)", "transparent"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.sheenGradient}
            />
          </Animated.View>

          <View style={styles.headerTopRow}>
            <Text variant="labelSmall" style={styles.headerEyebrow}>
              {t("booking.confirmationCode").toUpperCase()}
            </Text>
            <StatusChip status={appointment.status} domain="appointment" />
          </View>

          <View style={styles.codeRow}>
            <Text variant="headlineMedium" style={styles.code}>
              {appointment.confirmation_code}
            </Text>
            <ScalePressable
              haptic="selection"
              scaleTo={0.94}
              onPress={() => void handleCopyCode()}
              testID="copy-voucher-code-btn"
            >
              <View style={styles.copyPill}>
                <MaterialCommunityIcons
                  name={copied ? "check" : "content-copy"}
                  size={13}
                  color="#FAF8F5"
                />
                <Text variant="labelSmall" style={styles.copyText}>
                  {copied ? t("booking.copied") : t("booking.copyCode")}
                </Text>
              </View>
            </ScalePressable>
          </View>

          <Text variant="bodySmall" style={styles.headerSub}>
            {appointment.salon_name}
            {appointment.salon_address ? ` · ${appointment.salon_address}` : ""}
          </Text>
        </LinearGradient>

        <View style={styles.perforationRow}>
          <View
            style={[
              styles.notch,
              styles.notchLeft,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
          />
          <View style={[styles.dashedLine, { borderBottomColor: theme.colors.outlineVariant }]} />
          <View
            style={[
              styles.notch,
              styles.notchRight,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
          />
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
    </FadeSlideIn>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
  },
  headerBand: {
    position: "relative",
    overflow: "hidden",
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 8,
  },
  sheenOverlay: {
    position: "absolute",
    top: -40,
    bottom: -40,
    width: 110,
  },
  sheenGradient: {
    flex: 1,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  headerEyebrow: {
    color: "#A39F99",
    letterSpacing: 1,
    fontFamily: fontFamilies.semiBold,
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  code: {
    color: "#FFFFFF",
    fontFamily: fontFamilies.bold,
    letterSpacing: 1.2,
  },
  copyPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    borderColor: "rgba(255, 255, 255, 0.24)",
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  copyText: {
    color: "#FAF8F5",
    fontFamily: fontFamilies.semiBold,
  },
  headerSub: {
    color: "#D4D4D8",
  },
  perforationRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 20,
    position: "relative",
  },
  dashedLine: {
    flex: 1,
    borderBottomWidth: 1,
    borderStyle: "dashed",
    marginHorizontal: 14,
  },
  notch: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
  },
  notchLeft: { left: -11 },
  notchRight: { right: -11 },
  body: {
    padding: 20,
    paddingTop: 12,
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
