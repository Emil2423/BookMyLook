import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, Chip, HelperText, Surface, Text, TextInput, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { useAppTheme } from "@/hooks/useAppTheme";
import { usePreferencesStore } from "@/store/preferencesStore";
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
        <View style={styles.topActions}>
          <Button
            compact
            icon="translate"
            mode="outlined"
            onPress={() => void setLocale(locale === "en" ? "az" : "en")}
            testID="login-locale-toggle"
          >
            {locale.toUpperCase()}
          </Button>
          <Button
            compact
            icon={isDark ? "weather-sunny" : "moon-waning-crescent"}
            mode="outlined"
            onPress={() => void toggleTheme()}
            testID="login-theme-toggle"
          >
            {isDark ? t("profile.lightMode") : t("profile.darkMode")}
          </Button>
        </View>

        <View style={styles.brandHero}>
          <View style={[styles.logoBox, { backgroundColor: theme.colors.primary }]}>
            <MaterialCommunityIcons name="scissors-cutting" size={26} color={theme.colors.onPrimary} />
          </View>
          <Text variant="headlineMedium" style={[styles.brandName, { color: theme.colors.primary }]}>
            {t("common.appName")}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            Baku Salon Atelier & Booking
          </Text>
        </View>

        <Surface
          style={[
            styles.card,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
          ]}
          elevation={2}
        >
          <Text variant="titleLarge" style={styles.subtitle}>
            {t("auth.loginTitle")}
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
            {t("auth.loginSubtitle")}
          </Text>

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
                left={<TextInput.Icon icon="email-outline" />}
                testID="login-email"
                error={Boolean(errors.email)}
              />
            )}
          />
          <HelperText type="error" visible={Boolean(errors.email)}>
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
                left={<TextInput.Icon icon="lock-outline" />}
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
          <HelperText type="error" visible={Boolean(errors.password || apiErr)}>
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
            onPress={() => router.push("/(auth)/register")}
            testID="go-to-register"
          >
            {t("auth.noAccount")}
          </Button>

          {__DEV__ ? (
            <View style={[styles.demoBox, { borderTopColor: theme.colors.outlineVariant }]}>
              <Text variant="labelMedium" style={styles.demoHeading}>
                {t("auth.demoAccounts")}
              </Text>
              <View style={styles.chipRow}>
                {DEMO_ACCOUNTS.map((item) => (
                  <Chip
                    key={item.role}
                    mode="outlined"
                    icon="account-key-outline"
                    testID={`demo-fill-${item.role}`}
                    onPress={() => {
                      setValue("email", item.email, { shouldValidate: true });
                      setValue("password", "Password123!", { shouldValidate: true });
                    }}
                  >
                    {t(`enums.role.${item.role}`)}
                  </Chip>
                ))}
              </View>
            </View>
          ) : null}
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flexGrow: 1, padding: 20, justifyContent: "center" },
  topActions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginBottom: 16 },
  brandHero: { alignItems: "center", gap: 6, marginBottom: 18 },
  logoBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  brandName: { fontWeight: "800", letterSpacing: 0.3 },
  card: { padding: 22, borderRadius: 24, borderWidth: 1 },
  subtitle: { fontWeight: "700", marginBottom: 4 },
  submitBtn: { marginTop: 8, marginBottom: 8, borderRadius: 14 },
  submitBtnContent: { paddingVertical: 4 },
  demoBox: { marginTop: 16, paddingTop: 14, borderTopWidth: 1 },
  demoHeading: { marginBottom: 8, fontWeight: "700" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
