import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { ErrorBanner } from "@/components/ErrorBanner";
import { VoucherCard } from "@/components/VoucherCard";
import { BookingCardSkeleton, ResponsiveContainer } from "@/components/motion";
import { fontFamilies } from "@/theme/tokens";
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
    return (
      <ResponsiveContainer maxWidth={560} fill style={styles.skeletonWrap}>
        <BookingCardSkeleton />
        <BookingCardSkeleton />
      </ResponsiveContainer>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.scrollContent}
    >
      <ResponsiveContainer maxWidth={560} style={styles.inner}>
        <Text variant="headlineSmall" style={[styles.title, { color: theme.colors.onSurface }]}>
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
          contentStyle={styles.btnContent}
          testID="voucher-done-btn"
        >
          {t("tabs.customer.bookings")}
        </Button>
      </ResponsiveContainer>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  skeletonWrap: { padding: 16, gap: 12 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  inner: { gap: 16 },
  title: { fontFamily: fontFamilies.bold, letterSpacing: -0.3 },
  btn: { marginTop: 4, borderRadius: 14 },
  btnContent: { height: 48 },
});
