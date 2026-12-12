import React from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Chip, HelperText, Surface, Text, TextInput, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { roleHomeRoute } from "@/utils/role";
import { registerSchema, type RegisterFormValues } from "./schemas";
import { useRegisterMutation } from "./useAuthMutations";

const SELECTABLE_ROLES: Array<"CUSTOMER" | "STAFF" | "OWNER"> = ["CUSTOMER", "STAFF", "OWNER"];

export function RegisterScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const registerMutation = useRegisterMutation();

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
        <Surface style={styles.card} elevation={2}>
          <Text variant="headlineSmall" style={[styles.title, { color: theme.colors.primary }]}>
            {t("auth.registerTitle")}
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 16 }}>
            {t("auth.registerSubtitle")}
          </Text>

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
                secureTextEntry
                mode="outlined"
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
                {SELECTABLE_ROLES.map((r) => (
                  <Chip
                    key={r}
                    selected={value === r}
                    onPress={() => onChange(r)}
                    testID={`role-chip-${r}`}
                  >
                    {t(`enums.role.${r}`)}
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
  card: { padding: 20, borderRadius: 16 },
  title: { fontWeight: "700", marginBottom: 4 },
  roleLabel: { marginTop: 4, marginBottom: 8 },
  roleRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  submitBtn: { marginTop: 8, marginBottom: 8 },
});
