import React from "react";
import { StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { fontFamilies, getStatusBadgeTone } from "@/theme/tokens";
import type {
  AppointmentStatus,
  PaymentStatus,
  ReviewModerationStatus,
  SalonStatus,
} from "@/types/enums";

type StatusKind = AppointmentStatus | SalonStatus | PaymentStatus | ReviewModerationStatus;

interface StatusChipProps {
  status: StatusKind;
  domain?: "appointment" | "salon" | "payment" | "reviewModeration";
}

export function StatusChip({ status, domain = "appointment" }: StatusChipProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const tone = getStatusBadgeTone(status, theme.dark);
  const key =
    domain === "salon"
      ? `enums.salonStatus.${status}`
      : domain === "payment"
        ? `enums.paymentStatus.${status}`
        : domain === "reviewModeration"
          ? `enums.reviewModerationStatus.${status}`
          : `enums.appointmentStatus.${status}`;

  return (
    <View style={[styles.pill, { backgroundColor: tone.background, borderColor: tone.border }]}>
      <View style={[styles.dot, { backgroundColor: tone.text }]} />
      <Text variant="labelSmall" style={[styles.label, { color: tone.text }]}>
        {t(key)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontFamily: fontFamilies.semiBold,
  },
});
