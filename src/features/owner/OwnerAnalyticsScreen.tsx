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
import { AvatarBadge } from "@/components/AvatarBadge";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { MetricTile } from "@/components/MetricTile";
import { SectionHeader } from "@/components/SectionHeader";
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

      {salonId === null ? (
        <EmptyState
          icon="chart-box-outline"
          title={t("owner.emptySalonTitle")}
          subtitle={t("owner.emptySalonSubtitle")}
        />
      ) : analyticsQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : data ? (
        <>
          <View style={styles.kpiRow}>
            <MetricTile
              icon="cash-multiple"
              label={t("owner.totalRevenue")}
              value={formatPrice(data.total_revenue)}
              tone="primary"
            />
            <MetricTile
              icon="check-circle-outline"
              label={t("owner.paidRevenue")}
              value={formatPrice(data.paid_revenue)}
              tone="success"
            />
          </View>
          <View style={styles.kpiRow}>
            <MetricTile
              icon="clock-outline"
              label={t("owner.unpaidRevenue")}
              value={formatPrice(data.unpaid_revenue)}
              tone="warning"
            />
            <MetricTile
              icon="calendar-check-outline"
              label={t("owner.totalAppointments")}
              value={data.total_appointments}
              tone="secondary"
            />
          </View>

          <Card style={[styles.chartCard, { borderColor: theme.colors.outlineVariant }]}>
            <Card.Content style={styles.chartBody}>
              <SectionHeader title={t("owner.totalRevenue")} />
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

          <Card style={[styles.chartCard, { borderColor: theme.colors.outlineVariant }]}>
            <Card.Content style={styles.chartBody}>
              <SectionHeader title={t("owner.peakHours")} />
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

          <Surface
            style={[
              styles.leaderboard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
            ]}
            elevation={1}
          >
            <SectionHeader title={t("owner.topStaff")} />
            {data.top_staff.map((row, idx) => (
              <View
                key={row.staff_id}
                style={styles.leaderRow}
                testID={`top-staff-${row.staff_id}`}
              >
                <View
                  style={[
                    styles.rankBadge,
                    {
                      backgroundColor:
                        idx === 0 ? theme.colors.secondaryContainer : theme.colors.surfaceVariant,
                    },
                  ]}
                >
                  <Text
                    variant="labelMedium"
                    style={{
                      fontWeight: "800",
                      color:
                        idx === 0 ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant,
                    }}
                  >
                    #{idx + 1}
                  </Text>
                </View>
                <AvatarBadge name={row.full_name} size={36} tone="primary" />
                <View style={styles.flex}>
                  <Text variant="titleSmall" style={styles.bold}>
                    {row.full_name}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {row.completed_count} {t("enums.appointmentStatus.COMPLETED")} · ★{" "}
                    {toNumber(row.avg_rating).toFixed(1)}
                  </Text>
                </View>
                <Text variant="titleSmall" style={[styles.bold, { color: theme.colors.primary }]}>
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
  bold: { fontWeight: "800" },
  loader: { marginTop: 40 },
  kpiRow: { flexDirection: "row", gap: 10 },
  chartCard: { borderRadius: 18, borderWidth: 1 },
  chartBody: { gap: 12 },
  leaderboard: { padding: 16, borderRadius: 18, borderWidth: 1, gap: 12 },
  leaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  flex: { flex: 1 },
});
