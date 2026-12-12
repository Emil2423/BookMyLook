import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, HelperText, Surface, Text, TextInput, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { ErrorBanner } from "@/components/ErrorBanner";
import { joinSalonSchema, type JoinSalonFormValues } from "./schemas";
import { useJoinSalonMutation } from "./useStaff";

export function JoinSalonScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const joinMutation = useJoinSalonMutation();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<JoinSalonFormValues>({
    resolver: zodResolver(joinSalonSchema),
    defaultValues: {
      invite_code: "",
      specialization: "",
      bio: "",
    },
  });

  const onSubmit = async (values: JoinSalonFormValues) => {
    try {
      await joinMutation.mutateAsync({
        invite_code: values.invite_code.trim().toUpperCase(),
        specialization: values.specialization?.trim() || undefined,
        bio: values.bio?.trim() || undefined,
      });
    } catch {
      // Normalized error is rendered by ErrorBanner via joinMutation.error
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.container}
    >
      <Surface style={styles.card} elevation={1}>
        <Text variant="headlineSmall" style={styles.title}>
          {t("staff.joinTitle")}
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {t("staff.joinSubtitle")}
        </Text>

        <ErrorBanner
          message={joinMutation.error ? normalizeApiError(joinMutation.error).message : null}
        />

        <Controller
          control={control}
          name="invite_code"
          render={({ field: { onChange, value } }) => (
            <View>
              <TextInput
                label={t("staff.inviteCodeLabel")}
                placeholder={t("staff.inviteCodePlaceholder")}
                value={value}
                onChangeText={onChange}
                autoCapitalize="characters"
                mode="outlined"
                testID="invite-code-input"
              />
              {errors.invite_code ? (
                <HelperText type="error" visible>
                  {errors.invite_code.message}
                </HelperText>
              ) : null}
            </View>
          )}
        />

        <Controller
          control={control}
          name="specialization"
          render={({ field: { onChange, value } }) => (
            <TextInput
              label={t("staff.specializationLabel")}
              value={value ?? ""}
              onChangeText={onChange}
              mode="outlined"
              testID="join-specialization-input"
            />
          )}
        />

        <Controller
          control={control}
          name="bio"
          render={({ field: { onChange, value } }) => (
            <TextInput
              label={t("staff.bioLabel")}
              value={value ?? ""}
              onChangeText={onChange}
              mode="outlined"
              multiline
              numberOfLines={3}
              testID="join-bio-input"
            />
          )}
        />

        <Button
          mode="contained"
          loading={joinMutation.isPending}
          onPress={() => void handleSubmit(onSubmit)()}
          testID="join-salon-btn"
        >
          {t("staff.joinButton")}
        </Button>
      </Surface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 16, justifyContent: "center" },
  card: { padding: 20, borderRadius: 16, gap: 12 },
  title: { fontWeight: "700" },
});
