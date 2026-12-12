import React from "react";
import { StyleSheet } from "react-native";
import { Banner, Button, Text, useTheme } from "react-native-paper";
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
    <Banner
      visible
      style={[styles.banner, { backgroundColor: theme.colors.errorContainer }]}
      actions={
        onRetry
          ? [
              {
                label: t("common.retry"),
                onPress: onRetry,
              },
            ]
          : []
      }
    >
      <Text style={{ color: theme.colors.onErrorContainer }}>{message}</Text>
      {onRetry ? <Button onPress={onRetry}>{t("common.retry")}</Button> : null}
    </Banner>
  );
}

const styles = StyleSheet.create({
  banner: { marginBottom: 12, borderRadius: 10 },
});
