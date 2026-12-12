import React from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { ActivityIndicator, Card, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { usePreferencesStore } from "@/store/preferencesStore";
import { formatDateTime } from "@/utils/format";
import { useAuditLogsQuery } from "./useAdmin";

export function AuditLogsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const locale = usePreferencesStore((s) => s.locale);
  const logsQuery = useAuditLogsQuery();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text variant="headlineSmall" style={styles.heading}>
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
            <Card style={styles.card} testID={`audit-log-${item.id}`}>
              <Card.Content style={styles.cardBody}>
                <Text variant="titleSmall" style={styles.bold}>
                  {item.action}
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {item.actor_name ?? `User #${item.actor_id}`} · {item.target_type} #
                  {item.target_id}
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {formatDateTime(item.created_at, locale)}
                </Text>
              </Card.Content>
            </Card>
          )}
          ListEmptyComponent={<EmptyState title={t("admin.emptyQueue")} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  heading: { fontWeight: "700", marginBottom: 10 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { borderRadius: 14, marginBottom: 8 },
  cardBody: { gap: 4 },
  bold: { fontWeight: "700" },
});
