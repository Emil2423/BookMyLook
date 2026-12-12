import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { statusBadgeColors } from "@/theme/tokens";
import type { AppointmentStatus, PaymentStatus, SalonStatus } from "@/types/enums";

type StatusKind = AppointmentStatus | SalonStatus | PaymentStatus;

interface StatusChipProps {
  status: StatusKind;
  domain?: "appointment" | "salon" | "payment";
}

export function StatusChip({ status, domain = "appointment" }: StatusChipProps) {
  const { t } = useTranslation();
  const tone = statusBadgeColors[status];
  const key =
    domain === "salon"
      ? `enums.salonStatus.${status}`
      : domain === "payment"
        ? `enums.paymentStatus.${status}`
        : `enums.appointmentStatus.${status}`;

  return (
    <View style={[styles.pill, { backgroundColor: tone.background, borderColor: tone.border }]}>
      <Text variant="labelSmall" style={[styles.label, { color: tone.text }]}>
        {t(key)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  label: {
    fontWeight: "700",
  },
});
