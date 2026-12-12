import React, { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, HelperText, Text, TextInput, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { LOGIN_EDITORIAL_IMAGE } from "@/assets/salonImages";
import { useAppTheme } from "@/hooks/useAppTheme";
import { usePreferencesStore } from "@/store/preferencesStore";
import { fontFamilies } from "@/theme/tokens";
import type { UserRole } from "@/types/enums";
import { roleHomeRoute } from "@/utils/role";
import { loginSchema, type LoginFormValues } from "./schemas";
import { useLoginMutation } from "./useAuthMutations";

const DEMO_ACCOUNTS: { role: UserRole; email: string }[] = [
  { role: "CUSTOMER", email: "customer@bookmylook.az" },
  { role: "STAFF", email: "staff@bookmylook.az" },
  { role: "OWNER", email: "owner@bookmylook.az" },
  { role: "ADMIN", email: "admin@bookmylook.az" },
];

export function LoginScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { isDark, toggleTheme } = useAppTheme();
  const locale = usePreferencesStore((s) => s.locale);
  const setLocale = usePreferencesStore((s) => s.setLocale);
  const loginMutation = useLoginMutation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const role = await loginMutation.mutateAsync(values);
      if (role) {
        router.replace(roleHomeRoute(role) as never);
      }
    } catch {
      // Normalized error displayed via loginMutation.error
    }
  };

  const apiErr = loginMutation.error ? normalizeApiError(loginMutation.error).message : null;

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.topRow}>
          <Text variant="titleLarge" style={[styles.wordmark, { color: theme.colors.onSurface }]}>
            {t("common.appName")}
          </Text>
          <View style={styles.topActions}>
            <TouchableOpacity
              onPress={() => void setLocale(locale === "en" ? "az" : "en")}
              testID="login-locale-toggle"
              activeOpacity={0.75}
              style={[
                styles.iconPill,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
              ]}
            >
              <Text variant="labelMedium" style={[styles.semi, { color: theme.colors.onSurface }]}>
                {locale.toUpperCase()}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void toggleTheme()}
              testID="login-theme-toggle"
              accessibilityLabel={isDark ? t("profile.lightMode") : t("profile.darkMode")}
              activeOpacity={0.75}
              style={[
                styles.iconCircle,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
              ]}
            >
              <MaterialCommunityIcons
                name={isDark ? "weather-sunny" : "moon-waning-crescent"}
                size={16}
                color={theme.colors.onSurface}
              />
            </TouchableOpacity>
          </View>
        </View>

        <Image source={LOGIN_EDITORIAL_IMAGE} style={styles.heroPhoto} resizeMode="cover" />

        <View style={styles.headingBlock}>
          <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onSurface }]}>
            {t("auth.loginTitle")}
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {t("auth.loginSubtitle")}
          </Text>
        </View>

        <View style={styles.formBlock}>
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label={t("auth.email")}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="none"
                keyboardType="email-address"
                mode="outlined"
                outlineStyle={styles.inputOutline}
                style={{ backgroundColor: theme.colors.surface }}
                testID="login-email"
                error={Boolean(errors.email)}
              />
            )}
          />
          <HelperText type="error" visible={Boolean(errors.email)} style={styles.helper}>
            {errors.email?.message}
          </HelperText>

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label={t("auth.password")}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry={!showPassword}
                mode="outlined"
                outlineStyle={styles.inputOutline}
                style={{ backgroundColor: theme.colors.surface }}
                right={
                  <TextInput.Icon
                    icon={showPassword ? "eye-off-outline" : "eye-outline"}
                    onPress={() => setShowPassword((prev) => !prev)}
                  />
                }
                testID="login-password"
                error={Boolean(errors.password)}
              />
            )}
          />
          <HelperText type="error" visible={Boolean(errors.password || apiErr)} style={styles.helper}>
            {errors.password?.message ?? apiErr}
          </HelperText>

          <Button
            mode="contained"
            onPress={() => void handleSubmit(onSubmit)()}
            loading={loginMutation.isPending}
            disabled={loginMutation.isPending}
            style={styles.submitBtn}
            contentStyle={styles.submitBtnContent}
            testID="login-submit"
          >
            {t("auth.signIn")}
          </Button>

          <Button
            mode="text"
            textColor={theme.colors.onSurface}
            onPress={() => router.push("/(auth)/register")}
            testID="go-to-register"
          >
            {t("auth.noAccount")}
          </Button>
        </View>

        {__DEV__ ? (
          <View style={[styles.demoBox, { borderTopColor: theme.colors.outlineVariant }]}>
            <Text
              variant="labelSmall"
              style={[styles.demoHeading, { color: theme.colors.onSurfaceVariant }]}
            >
              {t("auth.demoAccounts").toUpperCase()}
            </Text>
            <View style={styles.chipRow}>
              {DEMO_ACCOUNTS.map((item) => (
                <TouchableOpacity
                  key={item.role}
                  activeOpacity={0.78}
                  testID={`demo-fill-${item.role}`}
                  onPress={() => {
                    setValue("email", item.email, { shouldValidate: true });
                    setValue("password", "Password123!", { shouldValidate: true });
                  }}
                  style={[
                    styles.demoPill,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.outlineVariant,
                    },
                  ]}
                >
                  <Text variant="labelMedium" style={{ color: theme.colors.onSurface }}>
                    {t(`enums.role.${item.role}`)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 18, paddingBottom: 28, gap: 16 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  wordmark: { fontFamily: fontFamilies.bold, letterSpacing: -0.3 },
  topActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconPill: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  heroPhoto: { width: "100%", height: 136, borderRadius: 16 },
  headingBlock: { gap: 4 },
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.5 },
  formBlock: { gap: 2 },
  inputOutline: { borderRadius: 12 },
  helper: { marginBottom: 4 },
  submitBtn: { marginTop: 6, marginBottom: 6, borderRadius: 12 },
  submitBtnContent: { height: 48 },
  semi: { fontFamily: fontFamilies.semiBold },
  demoBox: { marginTop: 8, paddingTop: 16, borderTopWidth: 1, gap: 10 },
  demoHeading: { fontFamily: fontFamilies.semiBold, letterSpacing: 0.6 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  demoPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
});
