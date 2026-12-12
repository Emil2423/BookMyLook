import React from "react";
import { StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, Surface, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";

interface ErrorBannerProps {
  message: string | null | undefined;
  onRetry?: () => void;
}

export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  if (!message) return null;

  return (
    <Surface
      style={[
        styles.banner,
        {
          backgroundColor: theme.colors.errorContainer,
          borderColor: theme.colors.error,
        },
      ]}
      elevation={0}
    >
      <MaterialCommunityIcons
        name="alert-circle-outline"
        size={20}
        color={theme.colors.onErrorContainer}
      />
      <View style={styles.textWrap}>
        <Text variant="bodySmall" style={{ color: theme.colors.onErrorContainer }}>
          {message}
        </Text>
      </View>
      {onRetry ? (
        <Button
          compact
          mode="text"
          textColor={theme.colors.onErrorContainer}
          onPress={onRetry}
        >
          {t("common.retry")}
        </Button>
      ) : null}
    </Surface>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  textWrap: {
    flex: 1,
  },
});
