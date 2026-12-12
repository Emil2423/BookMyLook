import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { BarChart } from "react-native-gifted-charts";
import {
  ActivityIndicator,
  Card,
  SegmentedButtons,
  Surface,
  Text,
  useTheme,
} from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { ErrorBanner } from "@/components/ErrorBanner";
import { toNumber } from "@/utils/booking";
import { formatPrice } from "@/utils/format";
import { useActiveOwnerSalon, useOwnerAnalyticsQuery } from "./useOwner";

export function OwnerAnalyticsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { activeSalon } = useActiveOwnerSalon();
  const salonId = activeSalon?.id ?? null;

  const [period, setPeriod] = useState<"daily" | "monthly">("daily");
  const analyticsQuery = useOwnerAnalyticsQuery(salonId, period);
  const data = analyticsQuery.data;

  const revenueBars = (data?.revenue_series ?? []).map((pt) => ({
    value: toNumber(pt.revenue),
    label: pt.label,
    frontColor: theme.colors.primary,
  }));

  const peakHourBars = (data?.peak_hours ?? []).map((pt) => ({
    value: pt.count,
    label: pt.hour,
    frontColor: theme.colors.secondary,
  }));

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.container}
    >
      <Text variant="headlineSmall" style={styles.bold}>
        {t("owner.analyticsTitle")}
      </Text>

      <SegmentedButtons
        value={period}
        onValueChange={(v) => setPeriod(v as "daily" | "monthly")}
        buttons={[
          { value: "daily", label: t("owner.daily"), testID: "analytics-period-daily" },
          { value: "monthly", label: t("owner.monthly"), testID: "analytics-period-monthly" },
        ]}
      />

      <ErrorBanner
        message={analyticsQuery.error ? normalizeApiError(analyticsQuery.error).message : null}
        onRetry={() => void analyticsQuery.refetch()}
      />

      {analyticsQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : data ? (
        <>
          <View style={styles.kpiGrid}>
            <Surface style={styles.kpiCard} elevation={1}>
              <Text variant="labelMedium">{t("owner.totalRevenue")}</Text>
              <Text variant="titleLarge" style={styles.bold}>
                {formatPrice(data.total_revenue)}
              </Text>
            </Surface>
            <Surface style={styles.kpiCard} elevation={1}>
              <Text variant="labelMedium">{t("owner.paidRevenue")}</Text>
              <Text variant="titleLarge" style={styles.bold}>
                {formatPrice(data.paid_revenue)}
              </Text>
            </Surface>
            <Surface style={styles.kpiCard} elevation={1}>
              <Text variant="labelMedium">{t("owner.unpaidRevenue")}</Text>
              <Text variant="titleLarge" style={styles.bold}>
                {formatPrice(data.unpaid_revenue)}
              </Text>
            </Surface>
            <Surface style={styles.kpiCard} elevation={1}>
              <Text variant="labelMedium">{t("owner.totalAppointments")}</Text>
              <Text variant="titleLarge" style={styles.bold}>
                {data.total_appointments}
              </Text>
            </Surface>
          </View>

          <Card style={styles.chartCard}>
            <Card.Content style={styles.chartBody}>
              <Text variant="titleMedium" style={styles.bold}>
                {t("owner.totalRevenue")}
              </Text>
              <BarChart
                data={revenueBars}
                barWidth={32}
                noOfSections={4}
                isAnimated={false}
                yAxisTextStyle={{ color: theme.colors.onSurfaceVariant }}
                xAxisLabelTextStyle={{ color: theme.colors.onSurfaceVariant }}
              />
            </Card.Content>
          </Card>

          <Card style={styles.chartCard}>
            <Card.Content style={styles.chartBody}>
              <Text variant="titleMedium" style={styles.bold}>
                {t("owner.peakHours")}
              </Text>
              <BarChart
                data={peakHourBars}
                barWidth={28}
                noOfSections={4}
                isAnimated={false}
                yAxisTextStyle={{ color: theme.colors.onSurfaceVariant }}
                xAxisLabelTextStyle={{ color: theme.colors.onSurfaceVariant }}
              />
            </Card.Content>
          </Card>

          <Surface style={styles.leaderboard} elevation={1}>
            <Text variant="titleMedium" style={styles.bold}>
              {t("owner.topStaff")}
            </Text>
            {data.top_staff.map((row) => (
              <View
                key={row.staff_id}
                style={styles.leaderRow}
                testID={`top-staff-${row.staff_id}`}
              >
                <View style={styles.flex}>
                  <Text variant="titleSmall" style={styles.bold}>
                    {row.full_name}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {row.completed_count} {t("enums.appointmentStatus.COMPLETED")} · ★{" "}
                    {toNumber(row.avg_rating).toFixed(1)}
                  </Text>
                </View>
                <Text variant="titleSmall" style={styles.bold}>
                  {formatPrice(row.revenue)}
                </Text>
              </View>
            ))}
          </Surface>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  bold: { fontWeight: "700" },
  loader: { marginTop: 40 },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  kpiCard: { width: "48%", padding: 14, borderRadius: 14, gap: 4 },
  chartCard: { borderRadius: 14 },
  chartBody: { gap: 12 },
  leaderboard: { padding: 14, borderRadius: 14, gap: 10 },
  leaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  flex: { flex: 1 },
});
