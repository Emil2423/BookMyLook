import React from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Card, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { normalizeApiError } from "@/api/errors";
import { usePreferencesStore } from "@/store/preferencesStore";
import { formatDateTime } from "@/utils/format";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "./useNotifications";

export function NotificationsInbox() {
  const { t } = useTranslation();
  const theme = useTheme();
  const locale = usePreferencesStore((s) => s.locale);

  const query = useNotificationsQuery();
  const markRead = useMarkNotificationReadMutation();
  const markAllRead = useMarkAllNotificationsReadMutation();

  const items = query.data ?? [];
  const unreadCount = items.filter((n) => !n.is_read).length;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>
          {t("notifications.title")} ({unreadCount})
        </Text>
        <Button
          compact
          mode="outlined"
          disabled={unreadCount === 0 || markAllRead.isPending}
          onPress={() => markAllRead.mutate()}
          testID="mark-all-read-btn"
        >
          {t("notifications.markAllRead")}
        </Button>
      </View>

      <ErrorBanner
        message={query.error ? normalizeApiError(query.error).message : null}
        onRetry={() => void query.refetch()}
      />

      {query.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          onRefresh={() => void query.refetch()}
          refreshing={query.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Card
              style={[
                styles.card,
                !item.is_read ? { borderLeftWidth: 4, borderLeftColor: theme.colors.primary } : null,
              ]}
              onPress={() => {
                if (!item.is_read) {
                  markRead.mutate(item.id);
                }
              }}
              testID={`notification-item-${item.id}`}
            >
              <Card.Content style={styles.cardBody}>
                <Text variant="titleSmall" style={styles.bold}>
                  {item.title}
                </Text>
                <Text variant="bodyMedium">{item.body}</Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {formatDateTime(item.sent_at, locale)}
                </Text>
              </Card.Content>
            </Card>
          )}
          ListEmptyComponent={<EmptyState title={t("notifications.empty")} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  title: { fontWeight: "700" },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { marginBottom: 8, borderRadius: 12 },
  cardBody: { gap: 4 },
  bold: { fontWeight: "700" },
});
