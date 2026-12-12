import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Chip, HelperText, Surface, Text, TextInput, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { authApi } from "@/api/auth";
import { normalizeApiError } from "@/api/errors";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useAuthStore } from "@/store/authStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { useLogout } from "./useAuthMutations";

export function ProfileScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { themeMode, setThemeMode } = useAppTheme();
  const locale = usePreferencesStore((s) => s.locale);
  const setLocale = usePreferencesStore((s) => s.setLocale);
  const user = useAuthStore((s) => s.user);
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const { logout } = useLogout();

  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await authApi.updateMe({ full_name: fullName.trim(), phone: phone.trim() });
      await refreshUser();
      setFeedback(t("profile.savedSuccess"));
    } catch (err) {
      setErrorMsg(normalizeApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/(auth)/login");
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.container}
    >
      <Text variant="headlineSmall" style={styles.heading}>
        {t("profile.title")}
      </Text>

      <Surface style={styles.card} elevation={1}>
        <Text variant="titleMedium" style={styles.bold}>
          {t("profile.accountDetails")}
        </Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {user?.email} · {user?.role ? t(`enums.role.${user.role}`) : ""}
        </Text>

        <TextInput
          label={t("auth.fullName")}
          value={fullName}
          onChangeText={setFullName}
          mode="outlined"
          testID="profile-fullname-input"
        />
        <TextInput
          label={t("auth.phone")}
          value={phone}
          onChangeText={setPhone}
          mode="outlined"
          testID="profile-phone-input"
        />
        {feedback ? (
          <HelperText type="info" visible>
            {feedback}
          </HelperText>
        ) : null}
        {errorMsg ? (
          <HelperText type="error" visible>
            {errorMsg}
          </HelperText>
        ) : null}
        <Button mode="contained" loading={saving} onPress={() => void handleSave()}>
          {t("profile.saveChanges")}
        </Button>
      </Surface>

      <Surface style={styles.card} elevation={1}>
        <Text variant="titleMedium" style={styles.bold}>
          {t("profile.theme")}
        </Text>
        <View style={styles.chipRow}>
          <Chip
            selected={themeMode === "light"}
            onPress={() => void setThemeMode("light")}
            testID="theme-light-chip"
          >
            {t("profile.lightMode")}
          </Chip>
          <Chip
            selected={themeMode === "dark"}
            onPress={() => void setThemeMode("dark")}
            testID="theme-dark-chip"
          >
            {t("profile.darkMode")}
          </Chip>
        </View>

        <Text variant="titleMedium" style={[styles.bold, styles.mt]}>
          {t("profile.language")}
        </Text>
        <View style={styles.chipRow}>
          <Chip
            selected={locale === "en"}
            onPress={() => void setLocale("en")}
            testID="locale-en-chip"
          >
            {t("profile.english")}
          </Chip>
          <Chip
            selected={locale === "az"}
            onPress={() => void setLocale("az")}
            testID="locale-az-chip"
          >
            {t("profile.azerbaijani")}
          </Chip>
        </View>
      </Surface>

      <Button
        mode="outlined"
        textColor={theme.colors.error}
        onPress={() => void handleLogout()}
        testID="profile-logout-btn"
      >
        {t("auth.logout")}
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16 },
  heading: { fontWeight: "700" },
  card: { padding: 16, borderRadius: 14, gap: 10 },
  bold: { fontWeight: "700" },
  mt: { marginTop: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
