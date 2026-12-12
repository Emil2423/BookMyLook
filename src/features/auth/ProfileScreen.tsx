import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, HelperText, Surface, Text, TextInput, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { authApi } from "@/api/auth";
import { normalizeApiError } from "@/api/errors";
import { AvatarBadge } from "@/components/AvatarBadge";
import { SectionHeader } from "@/components/SectionHeader";
import { FadeSlideIn, ResponsiveContainer, ScalePressable } from "@/components/motion";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useAuthStore } from "@/store/authStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies, shadows } from "@/theme/tokens";
import { triggerSuccessHaptic } from "@/utils/haptics";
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
      void triggerSuccessHaptic();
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
      contentContainerStyle={styles.scrollContent}
    >
      <ResponsiveContainer maxWidth={680} style={styles.container}>
        <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onSurface }]}>
          {t("profile.title")}
        </Text>

        <FadeSlideIn delay={30} distance={10}>
          <Surface
            style={[
              styles.heroCard,
              shadows.card,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
            ]}
            elevation={0}
          >
            <AvatarBadge name={user?.full_name ?? t("common.appName")} size={56} />
            <View style={styles.heroInfo}>
              <Text variant="titleLarge" style={[styles.semi, { color: theme.colors.onSurface }]}>
                {user?.full_name ?? ""}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {user?.email ?? ""}
              </Text>
              {user?.role ? (
                <View
                  style={[
                    styles.roleTag,
                    {
                      backgroundColor: theme.colors.surfaceVariant,
                      borderColor: theme.colors.outlineVariant,
                    },
                  ]}
                >
                  <Text variant="labelSmall" style={{ color: theme.colors.onSurface }}>
                    {t(`enums.role.${user.role}`)}
                  </Text>
                </View>
              ) : null}
            </View>
          </Surface>
        </FadeSlideIn>

        <FadeSlideIn delay={80} distance={12}>
          <Surface
            style={[
              styles.card,
              shadows.card,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
            ]}
            elevation={0}
          >
            <SectionHeader title={t("profile.accountDetails")} />

            <TextInput
              label={t("auth.fullName")}
              value={fullName}
              onChangeText={setFullName}
              mode="outlined"
              outlineStyle={styles.inputOutline}
              testID="profile-fullname-input"
            />
            <TextInput
              label={t("auth.phone")}
              value={phone}
              onChangeText={setPhone}
              mode="outlined"
              outlineStyle={styles.inputOutline}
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
            <Button
              mode="contained"
              loading={saving}
              onPress={() => void handleSave()}
              style={styles.saveBtn}
            >
              {t("profile.saveChanges")}
            </Button>
          </Surface>
        </FadeSlideIn>

        <FadeSlideIn delay={130} distance={12}>
          <Surface
            style={[
              styles.card,
              shadows.card,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
            ]}
            elevation={0}
          >
            <SectionHeader title={t("profile.theme")} />
            <View style={styles.pillRow}>
              {[
                { mode: "light" as const, label: t("profile.lightMode"), icon: "weather-sunny" as const, id: "theme-light-chip" },
                { mode: "dark" as const, label: t("profile.darkMode"), icon: "moon-waning-crescent" as const, id: "theme-dark-chip" },
              ].map((item) => {
                const active = themeMode === item.mode;
                return (
                  <ScalePressable
                    key={item.mode}
                    haptic="selection"
                    scaleTo={0.95}
                    onPress={() => void setThemeMode(item.mode)}
                    testID={item.id}
                  >
                    <View
                      style={[
                        styles.prefPill,
                        active
                          ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                          : {
                              backgroundColor: theme.colors.surfaceVariant,
                              borderColor: theme.colors.outlineVariant,
                            },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={item.icon}
                        size={16}
                        color={active ? theme.colors.onPrimary : theme.colors.onSurfaceVariant}
                      />
                      <Text
                        variant="labelLarge"
                        style={{ color: active ? theme.colors.onPrimary : theme.colors.onSurface }}
                      >
                        {item.label}
                      </Text>
                    </View>
                  </ScalePressable>
                );
              })}
            </View>

            <SectionHeader title={t("profile.language")} />
            <View style={styles.pillRow}>
              {[
                { code: "en" as const, label: t("profile.english"), id: "locale-en-chip" },
                { code: "az" as const, label: t("profile.azerbaijani"), id: "locale-az-chip" },
              ].map((item) => {
                const active = locale === item.code;
                return (
                  <ScalePressable
                    key={item.code}
                    haptic="selection"
                    scaleTo={0.95}
                    onPress={() => void setLocale(item.code)}
                    testID={item.id}
                  >
                    <View
                      style={[
                        styles.prefPill,
                        active
                          ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                          : {
                              backgroundColor: theme.colors.surfaceVariant,
                              borderColor: theme.colors.outlineVariant,
                            },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="translate"
                        size={16}
                        color={active ? theme.colors.onPrimary : theme.colors.onSurfaceVariant}
                      />
                      <Text
                        variant="labelLarge"
                        style={{ color: active ? theme.colors.onPrimary : theme.colors.onSurface }}
                      >
                        {item.label}
                      </Text>
                    </View>
                  </ScalePressable>
                );
              })}
            </View>
          </Surface>
        </FadeSlideIn>

        <Button
          mode="outlined"
          icon="logout"
          textColor={theme.colors.error}
          onPress={() => void handleLogout()}
          style={[styles.logoutBtn, { borderColor: theme.colors.outlineVariant }]}
          testID="profile-logout-btn"
        >
          {t("auth.logout")}
        </Button>
      </ResponsiveContainer>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 32 },
  container: { gap: 14 },
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.4 },
  heroCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
  },
  heroInfo: { flex: 1, gap: 3 },
  roleTag: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 4,
  },
  card: { padding: 16, borderRadius: 18, borderWidth: 1, gap: 12 },
  inputOutline: { borderRadius: 12 },
  saveBtn: { borderRadius: 12, marginTop: 2 },
  semi: { fontFamily: fontFamilies.semiBold },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  prefPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  logoutBtn: { borderRadius: 12, marginTop: 4 },
});
