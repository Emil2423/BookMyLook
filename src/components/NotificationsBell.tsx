import React from "react";
import { StyleSheet, View } from "react-native";
import { Badge, IconButton } from "react-native-paper";

interface NotificationsBellProps {
  unreadCount: number;
  onPress: () => void;
}

export function NotificationsBell({ unreadCount, onPress }: NotificationsBellProps) {
  return (
    <View style={styles.wrap}>
      <IconButton
        icon="bell-outline"
        onPress={onPress}
        testID="notifications-bell"
        accessibilityLabel="Notifications"
      />
      {unreadCount > 0 ? (
        <Badge size={18} style={styles.badge} testID="notifications-unread-badge">
          {unreadCount}
        </Badge>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "relative", justifyContent: "center" },
  badge: { position: "absolute", top: 4, right: 4 },
});
