import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, Chip, HelperText, Surface, Text, TextInput, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { roleHomeRoute } from "@/utils/role";
import { registerSchema, type RegisterFormValues } from "./schemas";
import { useRegisterMutation } from "./useAuthMutations";

const SELECTABLE_ROLES: { role: "CUSTOMER" | "STAFF" | "OWNER"; icon: "account-outline" | "scissors-cutting" | "storefront-outline" }[] = [
  { role: "CUSTOMER", icon: "account-outline" },
  { role: "STAFF", icon: "scissors-cutting" },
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
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.brandHeader}>
          <View style={[styles.logoBox, { backgroundColor: theme.colors.primaryContainer }]}>
            <MaterialCommunityIcons name="account-plus-outline" size={24} color={theme.colors.primary} />
          </View>
          <Text variant="headlineSmall" style={[styles.title, { color: theme.colors.primary }]}>
            {t("auth.registerTitle")}
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: "center" }}>
            {t("auth.registerSubtitle")}
          </Text>
        </View>

        <Surface
          style={[
            styles.card,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
          ]}
          elevation={2}
        >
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
                left={<TextInput.Icon icon="account-outline" />}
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
                left={<TextInput.Icon icon="email-outline" />}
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
                left={<TextInput.Icon icon="phone-outline" />}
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
                left={<TextInput.Icon icon="lock-outline" />}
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

          <Text variant="labelLarge" style={styles.roleLabel}>
            {t("auth.selectRole")}
          </Text>
          <Controller
            control={control}
            name="role"
            render={({ field: { value, onChange } }) => (
              <View style={styles.roleRow}>
                {SELECTABLE_ROLES.map((item) => (
                  <Chip
                    key={item.role}
                    icon={item.icon}
                    selected={value === item.role}
                    onPress={() => onChange(item.role)}
                    testID={`role-chip-${item.role}`}
                  >
                    {t(`enums.role.${item.role}`)}
                  </Chip>
                ))}
              </View>
            )}
          />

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

          <Button mode="text" onPress={() => router.replace("/(auth)/login")}>
            {t("auth.hasAccount")}
          </Button>
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flexGrow: 1, padding: 20, justifyContent: "center" },
  brandHeader: { alignItems: "center", gap: 6, marginBottom: 16 },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  card: { padding: 22, borderRadius: 24, borderWidth: 1 },
  title: { fontWeight: "800" },
  roleLabel: { marginTop: 4, marginBottom: 8, fontWeight: "700" },
  roleRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  submitBtn: { marginTop: 8, marginBottom: 8, borderRadius: 14 },
  submitBtnContent: { paddingVertical: 4 },
});
