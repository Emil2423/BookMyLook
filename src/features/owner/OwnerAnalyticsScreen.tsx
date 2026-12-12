import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { BarChart } from "react-native-gifted-charts";
import {
  ActivityIndicator,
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
import { fontFamilies } from "@/theme/tokens";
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
      <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onSurface }]}>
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
              icon="trending-up"
              label={t("owner.totalRevenue")}
              value={formatPrice(data.total_revenue)}
              tone="primary"
            />
            <MetricTile
              icon="check-circle-outline"
              label={t("owner.completedCount")}
              value={data.status_breakdown.COMPLETED}
              tone="success"
            />
          </View>
          <View style={styles.kpiRow}>
            <MetricTile
              icon="clock-outline"
              label={t("owner.pendingCount")}
              value={data.status_breakdown.PENDING}
              tone="warning"
            />
            <MetricTile
              icon="calendar-check-outline"
              label={t("owner.totalAppointments")}
              value={data.total_appointments}
              tone="secondary"
            />
          </View>

          <Surface
            style={[
              styles.chartCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
            ]}
            elevation={0}
          >
            <SectionHeader title={t("owner.totalRevenue")} />
            {revenueBars.length > 0 ? (
              <BarChart
                data={revenueBars}
                barWidth={30}
                barBorderRadius={6}
                noOfSections={4}
                isAnimated={false}
                rulesColor={theme.colors.outlineVariant}
                yAxisColor={theme.colors.outlineVariant}
                xAxisColor={theme.colors.outlineVariant}
                yAxisTextStyle={{ color: theme.colors.onSurfaceVariant }}
                xAxisLabelTextStyle={{ color: theme.colors.onSurfaceVariant }}
              />
            ) : (
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {t("owner.noChartData")}
              </Text>
            )}
          </Surface>

          <Surface
            style={[
              styles.chartCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
            ]}
            elevation={0}
          >
            <SectionHeader title={t("owner.peakHours")} />
            {peakHourBars.length > 0 ? (
              <BarChart
                data={peakHourBars}
                barWidth={26}
                barBorderRadius={6}
                noOfSections={4}
                isAnimated={false}
                rulesColor={theme.colors.outlineVariant}
                yAxisColor={theme.colors.outlineVariant}
                xAxisColor={theme.colors.outlineVariant}
                yAxisTextStyle={{ color: theme.colors.onSurfaceVariant }}
                xAxisLabelTextStyle={{ color: theme.colors.onSurfaceVariant }}
              />
            ) : (
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {t("owner.noChartData")}
              </Text>
            )}
          </Surface>

          <Surface
            style={[
              styles.leaderboard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
            ]}
            elevation={0}
          >
            <SectionHeader title={t("owner.topStaff")} />
            {data.top_staff.map((row, idx) => (
              <View
                key={row.staff_id}
                style={[
                  styles.leaderRow,
                  idx < data.top_staff.length - 1
                    ? { borderBottomWidth: 1, borderBottomColor: theme.colors.outlineVariant }
                    : null,
                ]}
                testID={`top-staff-${row.staff_id}`}
              >
                <Text
                  variant="labelLarge"
                  style={[styles.rankNum, { color: theme.colors.onSurfaceVariant }]}
                >
                  #{idx + 1}
                </Text>
                <AvatarBadge name={row.full_name} size={36} tone="primary" />
                <View style={styles.flex}>
                  <Text variant="titleSmall" style={styles.semi}>
                    {row.full_name}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {row.completed_count} {t("enums.appointmentStatus.COMPLETED")}
                    {row.avg_rating !== undefined ? ` · ★ ${toNumber(row.avg_rating).toFixed(1)}` : ""}
                  </Text>
                </View>
                <Text variant="titleSmall" style={[styles.semi, { color: theme.colors.onSurface }]}>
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
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.4 },
  semi: { fontFamily: fontFamilies.semiBold },
  loader: { marginTop: 40 },
  kpiRow: { flexDirection: "row", gap: 10 },
  chartCard: { padding: 16, borderRadius: 14, borderWidth: 1, gap: 12 },
  leaderboard: { padding: 16, borderRadius: 14, borderWidth: 1, gap: 10 },
  leaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
  },
  rankNum: { width: 24, fontFamily: fontFamilies.semiBold },
  flex: { flex: 1 },
});
