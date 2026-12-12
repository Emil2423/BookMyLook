import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { ActivityIndicator, Button, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { ErrorBanner } from "@/components/ErrorBanner";
import { VoucherCard } from "@/components/VoucherCard";
import { normalizeApiError } from "@/api/errors";
import { useVoucherQuery } from "./useBooking";

interface VoucherScreenProps {
  appointmentId: number;
}

export function VoucherScreen({ appointmentId }: VoucherScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const voucherQuery = useVoucherQuery(appointmentId);

  if (voucherQuery.isLoading) {
    return <ActivityIndicator size="large" style={styles.loader} />;
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.container}
    >
      <Text variant="headlineSmall" style={styles.title}>
        {t("booking.voucherTitle")}
      </Text>
      {voucherQuery.error ? (
        <ErrorBanner
          message={normalizeApiError(voucherQuery.error).message}
          onRetry={() => void voucherQuery.refetch()}
        />
      ) : null}
      {voucherQuery.data ? <VoucherCard appointment={voucherQuery.data} /> : null}
      <Button
        mode="contained"
        onPress={() => router.replace("/(customer)/bookings")}
        style={styles.btn}
        testID="voucher-done-btn"
      >
        {t("tabs.customer.bookings")}
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: 60 },
  container: { padding: 16, gap: 16 },
  title: { fontWeight: "700" },
  btn: { marginTop: 8 },
});
