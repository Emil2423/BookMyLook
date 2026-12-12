import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, HelperText, Surface, Text, TextInput, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { ErrorBanner } from "@/components/ErrorBanner";
import { useAuthStore } from "@/store/authStore";
import { fontFamilies } from "@/theme/tokens";
import { joinSalonSchema, type JoinSalonFormValues } from "./schemas";
import { useJoinSalonMutation } from "./useStaff";

export function JoinSalonScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const joinMutation = useJoinSalonMutation();
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const [refreshing, setRefreshing] = useState(false);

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

  const handleRefreshStatus = async () => {
    setRefreshing(true);
    try {
      await refreshUser();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.container}
    >
      <Surface
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
        ]}
        elevation={0}
      >
        <View
          style={[
            styles.badgeCircle,
            {
              backgroundColor: theme.colors.surfaceVariant,
              borderColor: theme.colors.outlineVariant,
            },
          ]}
        >
          <MaterialCommunityIcons name="key-variant" size={22} color={theme.colors.onSurface} />
        </View>
        <Text variant="headlineSmall" style={[styles.title, { color: theme.colors.onSurface }]}>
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
                outlineStyle={styles.inputOutline}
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
              outlineStyle={styles.inputOutline}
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
              outlineStyle={styles.inputOutline}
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
          style={styles.btn}
          testID="join-salon-btn"
        >
          {t("staff.joinButton")}
        </Button>

        <Button
          mode="outlined"
          icon="refresh"
          loading={refreshing}
          onPress={() => void handleRefreshStatus()}
          style={[styles.btn, { borderColor: theme.colors.outlineVariant }]}
          testID="refresh-staff-status-btn"
        >
          {t("staff.refreshStatus")}
        </Button>
      </Surface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 16, justifyContent: "center" },
  card: { padding: 20, borderRadius: 16, borderWidth: 1, gap: 12 },
  badgeCircle: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: { fontFamily: fontFamilies.bold },
  inputOutline: { borderRadius: 12 },
  btn: { borderRadius: 12 },
});
