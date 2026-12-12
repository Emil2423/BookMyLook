import React from "react";
import { StyleSheet, View } from "react-native";
import { Badge, IconButton, useTheme } from "react-native-paper";

interface NotificationsBellProps {
  unreadCount: number;
  onPress: () => void;
}

export function NotificationsBell({ unreadCount, onPress }: NotificationsBellProps) {
  const theme = useTheme();

  return (
    <View style={styles.wrap}>
      <IconButton
        icon="bell-outline"
        size={20}
        iconColor={theme.colors.onSurface}
        containerColor={theme.colors.surface}
        onPress={onPress}
        testID="notifications-bell"
        accessibilityLabel="Notifications"
        style={[styles.btn, { borderColor: theme.colors.outlineVariant }]}
      />
      {unreadCount > 0 ? (
        <Badge
          size={17}
          style={[
            styles.badge,
            { backgroundColor: theme.colors.secondary, color: theme.colors.onSecondary },
          ]}
          testID="notifications-unread-badge"
        >
          {unreadCount}
        </Badge>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "relative", justifyContent: "center" },
  btn: {
    margin: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
  },
  badge: { position: "absolute", top: -2, right: -2 },
});
