import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, HelperText, Text, TextInput, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { FadeSlideIn, ResponsiveContainer, ScalePressable } from "@/components/motion";
import { fontFamilies } from "@/theme/tokens";
import { roleHomeRoute } from "@/utils/role";
import { registerSchema, type RegisterFormValues } from "./schemas";
import { useRegisterMutation } from "./useAuthMutations";

const SELECTABLE_ROLES: {
  role: "CUSTOMER" | "OWNER";
  icon: "account-outline" | "storefront-outline";
}[] = [
  { role: "CUSTOMER", icon: "account-outline" },
  { role: "OWNER", icon: "storefront-outline" },
];

export function RegisterScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const registerMutation = useRegisterMutation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "+994",
      password: "",
      role: "CUSTOMER",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const role = await registerMutation.mutateAsync(values);
      if (role) {
        router.replace(roleHomeRoute(role) as never);
      }
    } catch {
      // Normalized error displayed via registerMutation.error
    }
  };

  const apiErr = registerMutation.error ? normalizeApiError(registerMutation.error).message : null;

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <ResponsiveContainer maxWidth={520} style={styles.container}>
          <FadeSlideIn distance={12} duration={280}>
            <View style={styles.headerBlock}>
              <Text variant="labelSmall" style={[styles.eyebrow, { color: theme.colors.secondary }]}>
                {t("common.appName").toUpperCase()}
              </Text>
              <Text variant="headlineMedium" style={[styles.title, { color: theme.colors.onSurface }]}>
                {t("auth.registerTitle")}
              </Text>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {t("auth.registerSubtitle")}
              </Text>
            </View>
          </FadeSlideIn>

          <FadeSlideIn delay={60} distance={14} duration={300}>
            <View style={styles.formBlock}>
              <Controller
                control={control}
                name="full_name"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label={t("auth.fullName")}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    mode="outlined"
                    outlineStyle={styles.inputOutline}
                    style={{ backgroundColor: theme.colors.surface }}
                    testID="register-fullname"
                    error={Boolean(errors.full_name)}
                  />
                )}
              />
              <HelperText type="error" visible={Boolean(errors.full_name)}>
                {errors.full_name?.message}
              </HelperText>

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
                    testID="register-email"
                    error={Boolean(errors.email)}
                  />
                )}
              />
              <HelperText type="error" visible={Boolean(errors.email)}>
                {errors.email?.message}
              </HelperText>

              <Controller
                control={control}
                name="phone"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    label={t("auth.phone")}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    keyboardType="phone-pad"
                    mode="outlined"
                    outlineStyle={styles.inputOutline}
                    style={{ backgroundColor: theme.colors.surface }}
                    testID="register-phone"
                    error={Boolean(errors.phone)}
                  />
                )}
              />
              <HelperText type="error" visible={Boolean(errors.phone)}>
                {errors.phone?.message}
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
                    testID="register-password"
                    error={Boolean(errors.password)}
                  />
                )}
              />
              <HelperText type="error" visible={Boolean(errors.password)}>
                {errors.password?.message}
              </HelperText>

              <Text variant="labelLarge" style={[styles.roleLabel, { color: theme.colors.onSurface }]}>
                {t("auth.selectRole")}
              </Text>
              <Controller
                control={control}
                name="role"
                render={({ field: { value, onChange } }) => (
                  <View style={styles.roleRow}>
                    {SELECTABLE_ROLES.map((item) => {
                      const selected = value === item.role;
                      return (
                        <ScalePressable
                          key={item.role}
                          haptic="selection"
                          scaleTo={0.95}
                          onPress={() => onChange(item.role)}
                          testID={`role-chip-${item.role}`}
                        >
                          <View
                            style={[
                              styles.rolePill,
                              selected
                                ? {
                                    backgroundColor: theme.colors.primary,
                                    borderColor: theme.colors.primary,
                                  }
                                : {
                                    backgroundColor: theme.colors.surface,
                                    borderColor: theme.colors.outlineVariant,
                                  },
                            ]}
                          >
                            <MaterialCommunityIcons
                              name={item.icon}
                              size={16}
                              color={selected ? theme.colors.onPrimary : theme.colors.onSurfaceVariant}
                            />
                            <Text
                              variant="labelLarge"
                              style={{
                                color: selected ? theme.colors.onPrimary : theme.colors.onSurface,
                              }}
                            >
                              {t(`enums.role.${item.role}`)}
                            </Text>
                          </View>
                        </ScalePressable>
                      );
                    })}
                  </View>
                )}
              />

              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 8 }}>
                {t("auth.staffProvisionedHint")}
              </Text>

              <HelperText type="error" visible={Boolean(apiErr)}>
                {apiErr}
              </HelperText>

              <Button
                mode="contained"
                onPress={() => void handleSubmit(onSubmit)()}
                loading={registerMutation.isPending}
                disabled={registerMutation.isPending}
                style={styles.submitBtn}
                contentStyle={styles.submitBtnContent}
                testID="register-submit"
              >
                {t("auth.signUp")}
              </Button>

              <Button
                mode="text"
                textColor={theme.colors.onSurface}
                onPress={() => router.replace("/(auth)/login")}
              >
                {t("auth.hasAccount")}
              </Button>
            </View>
          </FadeSlideIn>
        </ResponsiveContainer>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 32 },
  container: { gap: 18 },
  headerBlock: { gap: 4 },
  eyebrow: { fontFamily: fontFamilies.semiBold, letterSpacing: 1 },
  title: { fontFamily: fontFamilies.bold, letterSpacing: -0.5 },
  formBlock: { gap: 2 },
  inputOutline: { borderRadius: 12 },
  roleLabel: { marginTop: 4, marginBottom: 8, fontFamily: fontFamilies.semiBold },
  roleRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  submitBtn: { marginTop: 6, marginBottom: 6, borderRadius: 14 },
  submitBtnContent: { height: 50 },
});
