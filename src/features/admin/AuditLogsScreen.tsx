import React from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActivityIndicator, Surface, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies } from "@/theme/tokens";
import { formatDateTime } from "@/utils/format";
import { useAuditLogsQuery } from "./useAdmin";

export function AuditLogsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const locale = usePreferencesStore((s) => s.locale);
  const logsQuery = useAuditLogsQuery();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onSurface }]}>
        {t("admin.auditLogsTitle")}
      </Text>

      <ErrorBanner
        message={logsQuery.error ? normalizeApiError(logsQuery.error).message : null}
        onRetry={() => void logsQuery.refetch()}
      />

      {logsQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={logsQuery.data ?? []}
          keyExtractor={(item) => String(item.id)}
          onRefresh={() => void logsQuery.refetch()}
          refreshing={logsQuery.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Surface
              style={[
                styles.card,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.outlineVariant,
                },
              ]}
              elevation={0}
              testID={`audit-log-${item.id}`}
            >
              <View style={styles.cardRow}>
                <View style={[styles.iconBox, { backgroundColor: theme.colors.surfaceVariant }]}>
                  <MaterialCommunityIcons name="history" size={18} color={theme.colors.onSurface} />
                </View>
                <View style={styles.cardBody}>
                  <Text variant="titleSmall" style={styles.semi}>
                    {item.action}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {item.actor_name ?? `User #${item.actor_id}`} · {item.target_type} #
                    {item.target_id}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    {formatDateTime(item.created_at, locale)}
                  </Text>
                </View>
              </View>
            </Surface>
          )}
          ListEmptyComponent={<EmptyState icon="history" title={t("admin.emptyQueue")} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.4, marginBottom: 12 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  cardRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  iconBox: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  cardBody: { flex: 1, gap: 3 },
  semi: { fontFamily: fontFamilies.semiBold },
});
