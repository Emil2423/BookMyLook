import React, { type ComponentProps } from "react";
import { FlatList, StyleSheet, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActivityIndicator, Button, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { normalizeApiError } from "@/api/errors";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies } from "@/theme/tokens";
import type { NotificationType } from "@/types/enums";
import { formatDateTime } from "@/utils/format";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "./useNotifications";

function notificationIcon(
  type: NotificationType,
): ComponentProps<typeof MaterialCommunityIcons>["name"] {
  if (type === "BOOKING_CONFIRMED") return "check-circle-outline";
  if (type === "CANCELLED") return "close-circle-outline";
  if (type === "STATUS_CHANGED") return "calendar-sync-outline";
  return "bell-outline";
}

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
        <Text variant="headlineSmall" style={[styles.title, { color: theme.colors.onSurface }]}>
          {t("notifications.title")} ({unreadCount})
        </Text>
        <Button
          compact
          icon="check-all"
          mode="outlined"
          disabled={unreadCount === 0 || markAllRead.isPending}
          onPress={() => markAllRead.mutate()}
          style={{ borderColor: theme.colors.outlineVariant }}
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
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                if (!item.is_read) {
                  markRead.mutate(item.id);
                }
              }}
              testID={`notification-item-${item.id}`}
              style={[
                styles.rowCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: !item.is_read ? theme.colors.primary : theme.colors.outlineVariant,
                },
              ]}
            >
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: theme.colors.surfaceVariant,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={notificationIcon(item.type)}
                  size={18}
                  color={!item.is_read ? theme.colors.onSurface : theme.colors.onSurfaceVariant}
                />
              </View>
              <View style={styles.cardBody}>
                <View style={styles.titleLine}>
                  <Text
                    variant="titleSmall"
                    style={[styles.semi, styles.flex, { color: theme.colors.onSurface }]}
                  >
                    {item.title}
                  </Text>
                  {!item.is_read ? (
                    <View style={[styles.unreadDot, { backgroundColor: theme.colors.secondary }]} />
                  ) : null}
                </View>
                <Text variant="bodyMedium">{item.body}</Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {formatDateTime(item.sent_at, locale)}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <EmptyState icon="bell-check-outline" title={t("notifications.empty")} />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  title: { fontFamily: fontFamilies.bold },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  rowCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  cardBody: { flex: 1, gap: 4 },
  titleLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  semi: { fontFamily: fontFamilies.semiBold },
  flex: { flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
});
