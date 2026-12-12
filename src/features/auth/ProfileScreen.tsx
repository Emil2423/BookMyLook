import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Chip, HelperText, Surface, Text, TextInput, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { authApi } from "@/api/auth";
import { normalizeApiError } from "@/api/errors";
import { AvatarBadge } from "@/components/AvatarBadge";
import { SectionHeader } from "@/components/SectionHeader";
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

      <Surface
        style={[
          styles.heroCard,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
        ]}
        elevation={1}
      >
        <AvatarBadge name={user?.full_name ?? t("common.appName")} size={56} />
        <View style={styles.heroInfo}>
          <Text variant="titleLarge" style={styles.bold}>
            {user?.full_name ?? ""}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {user?.email ?? ""}
          </Text>
          {user?.role ? (
            <Chip compact icon="shield-account-outline" style={styles.roleBadge}>
              {t(`enums.role.${user.role}`)}
            </Chip>
          ) : null}
        </View>
      </Surface>

      <Surface
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
        ]}
        elevation={1}
      >
        <SectionHeader title={t("profile.accountDetails")} />

        <TextInput
          label={t("auth.fullName")}
          value={fullName}
          onChangeText={setFullName}
          mode="outlined"
          left={<TextInput.Icon icon="account-outline" />}
          testID="profile-fullname-input"
        />
        <TextInput
          label={t("auth.phone")}
          value={phone}
          onChangeText={setPhone}
          mode="outlined"
          left={<TextInput.Icon icon="phone-outline" />}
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
        <Button mode="contained" icon="content-save-outline" loading={saving} onPress={() => void handleSave()}>
          {t("profile.saveChanges")}
        </Button>
      </Surface>

      <Surface
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
        ]}
        elevation={1}
      >
        <SectionHeader title={t("profile.theme")} />
        <View style={styles.chipRow}>
          <Chip
            icon="weather-sunny"
            selected={themeMode === "light"}
            onPress={() => void setThemeMode("light")}
            testID="theme-light-chip"
          >
            {t("profile.lightMode")}
          </Chip>
          <Chip
            icon="moon-waning-crescent"
            selected={themeMode === "dark"}
            onPress={() => void setThemeMode("dark")}
            testID="theme-dark-chip"
          >
            {t("profile.darkMode")}
          </Chip>
        </View>

        <SectionHeader title={t("profile.language")} />
        <View style={styles.chipRow}>
          <Chip
            icon="translate"
            selected={locale === "en"}
            onPress={() => void setLocale("en")}
            testID="locale-en-chip"
          >
            {t("profile.english")}
          </Chip>
          <Chip
            icon="translate"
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
        icon="logout"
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
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  heading: { fontWeight: "800" },
  heroCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
  },
  heroInfo: { flex: 1, gap: 4 },
  roleBadge: { alignSelf: "flex-start", marginTop: 2 },
  card: { padding: 16, borderRadius: 18, borderWidth: 1, gap: 12 },
  bold: { fontWeight: "700" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
