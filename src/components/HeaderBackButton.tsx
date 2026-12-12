import React from "react";
import { IconButton } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

interface HeaderBackButtonProps {
  fallbackHref: string;
}

export function HeaderBackButton({ fallbackHref }: HeaderBackButtonProps) {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <IconButton
      icon="arrow-left"
      onPress={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace(fallbackHref as never);
        }
      }}
      accessibilityLabel={t("common.back")}
      testID="header-back-btn"
    />
  );
}
