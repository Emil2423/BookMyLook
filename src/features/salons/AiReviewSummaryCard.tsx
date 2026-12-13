import React from "react";
import { StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { brandColors, fontFamilies, shadows } from "@/theme/tokens";
import type { SalonReviewSummary } from "@/types/models";

interface AiReviewSummaryCardProps {
  summary: SalonReviewSummary | undefined;
}

export function AiReviewSummaryCard({ summary }: AiReviewSummaryCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();

  if (!summary || !summary.summary_text) {
    return null;
  }

  const accentGold = theme.dark ? brandColors.accentGoldDark : brandColors.accentGold;
  const positiveTone = theme.dark ? brandColors.successDark : brandColors.success;
  const warningTone = theme.dark ? brandColors.warningDark : brandColors.warning;

  return (
    <View
      testID="ai-review-summary-card"
      style={[
        styles.card,
        shadows.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: accentGold,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <MaterialCommunityIcons name="star-four-points" size={16} color={accentGold} />
          <Text variant="titleSmall" style={[styles.title, { color: theme.colors.onSurface }]}>
            {t("salon.aiSummaryTitle")}
          </Text>
        </View>
        {summary.positive_percent !== null ? (
          <View
            style={[
              styles.pctBadge,
              {
                backgroundColor: theme.dark ? "#06281E" : "#ECFDF5",
                borderColor: theme.dark ? "#115E48" : "#A7F3D0",
              },
            ]}
          >
            <Text variant="labelSmall" style={[styles.pctText, { color: positiveTone }]}>
              {t("salon.aiSummaryPositivePct", { percent: summary.positive_percent })}
            </Text>
          </View>
        ) : null}
      </View>

      <Text variant="bodyMedium" style={{ color: theme.colors.onSurface, lineHeight: 20 }}>
        {summary.summary_text}
      </Text>

      {summary.top_positives.length > 0 ? (
        <View style={styles.group}>
          <Text variant="labelSmall" style={[styles.groupLabel, { color: theme.colors.onSurfaceVariant }]}>
            {t("salon.aiSummaryPositives")}
          </Text>
          <View style={styles.pillsRow}>
            {summary.top_positives.map((item) => (
              <View
                key={`pos-${item}`}
                style={[
                  styles.pill,
                  {
                    backgroundColor: theme.dark ? "#06281E" : "#ECFDF5",
                    borderColor: theme.dark ? "#115E48" : "#A7F3D0",
                  },
                ]}
              >
                <MaterialCommunityIcons name="check-circle-outline" size={13} color={positiveTone} />
                <Text variant="labelSmall" style={{ color: positiveTone }}>
                  {item}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {summary.top_complaints.length > 0 ? (
        <View style={styles.group}>
          <Text variant="labelSmall" style={[styles.groupLabel, { color: theme.colors.onSurfaceVariant }]}>
            {t("salon.aiSummaryComplaints")}
          </Text>
          <View style={styles.pillsRow}>
            {summary.top_complaints.map((item) => (
              <View
                key={`cmp-${item}`}
                style={[
                  styles.pill,
                  {
                    backgroundColor: theme.dark ? "#2E1D07" : "#FFFBEB",
                    borderColor: theme.dark ? "#66400F" : "#FDE68A",
                  },
                ]}
              >
                <MaterialCommunityIcons name="alert-circle-outline" size={13} color={warningTone} />
                <Text variant="labelSmall" style={{ color: warningTone }}>
                  {item}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
        {t("salon.aiSummaryBasedOn", { count: summary.review_count })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 10,
    marginBottom: 4,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  titleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  title: {
    fontFamily: fontFamilies.bold,
    letterSpacing: -0.2,
  },
  pctBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  pctText: {
    fontFamily: fontFamilies.semiBold,
  },
  group: {
    gap: 6,
  },
  groupLabel: {
    fontFamily: fontFamilies.semiBold,
  },
  pillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
});
