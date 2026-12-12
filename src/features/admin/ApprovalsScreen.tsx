import React, { useState } from "react";
import { FlatList, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Dialog,
  HelperText,
  IconButton,
  Portal,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { getFallbackSalonImage, resolveImageSource } from "@/assets/salonImages";
import { AppImage } from "@/components/AppImage";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { StatusChip } from "@/components/StatusChip";
import { fontFamilies } from "@/theme/tokens";
import type { SalonStatus } from "@/types/enums";
import type { Salon } from "@/types/models";
import { useAdminSalonsQuery, useReviewSalonMutation } from "./useAdmin";

const APPROVAL_FILTERS: (SalonStatus | "ALL")[] = [
  "PENDING",
  "CHANGES_REQUESTED",
  "APPROVED",
  "REJECTED",
  "ALL",
];

interface ReviewTarget {
  salon: Salon;
  status: "REJECTED" | "CHANGES_REQUESTED";
}

function ReviewDialogBody({
  target,
  saving,
  dialogError,
  onDismiss,
  onSubmit,
}: {
  target: ReviewTarget;
  saving: boolean;
  dialogError: string | null;
  onDismiss: () => void;
  onSubmit: (note: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!note.trim()) {
      setNoteError(t("admin.adminNoteRequired"));
      return;
    }
    setNoteError(null);
    await onSubmit(note.trim());
  };

  return (
    <>
      <Dialog.Title>
        {target.status === "REJECTED" ? t("admin.reject") : t("admin.requestChanges")}
      </Dialog.Title>
      <Dialog.Content style={styles.dialogBody}>
        <ErrorBanner message={dialogError} />
        <Text variant="bodyMedium">{target.salon.name}</Text>
        <TextInput
          label={t("admin.adminNoteLabel")}
          value={note}
          onChangeText={setNote}
          mode="outlined"
          multiline
          numberOfLines={3}
          testID="admin-review-note-input"
        />
        {noteError ? (
          <HelperText type="error" visible testID="admin-note-error">
            {noteError}
          </HelperText>
        ) : null}
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>{t("common.cancel")}</Button>
        <Button
          mode="contained"
          loading={saving}
          onPress={() => void handleConfirm()}
          testID="confirm-admin-review-btn"
        >
          {t("common.submit")}
        </Button>
      </Dialog.Actions>
    </>
  );
}

export function ApprovalsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();

  const [statusFilter, setStatusFilter] = useState<SalonStatus | "ALL">("PENDING");
  const [reviewTarget, setReviewTarget] = useState<ReviewTarget | null>(null);

  const salonsQuery = useAdminSalonsQuery(statusFilter);
  const reviewMutation = useReviewSalonMutation();

  const apiErr = salonsQuery.error
    ? normalizeApiError(salonsQuery.error).message
    : reviewMutation.error
      ? normalizeApiError(reviewMutation.error).message
      : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Text variant="headlineMedium" style={[styles.bold, { color: theme.colors.onSurface }]}>
            {t("admin.approvalsTitle")}
          </Text>
          <View
            style={[
              styles.countPill,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
          >
            <Text variant="labelMedium" style={{ color: theme.colors.onSurface }}>
              {(salonsQuery.data ?? []).length}
            </Text>
          </View>
        </View>
        <IconButton
          icon="cog-outline"
          size={20}
          iconColor={theme.colors.onSurface}
          containerColor={theme.colors.surface}
          onPress={() => router.push("/(admin)/profile")}
          style={[styles.cogBtn, { borderColor: theme.colors.outlineVariant }]}
          testID="admin-profile-btn"
          accessibilityLabel={t("profile.title")}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterStrip}
        contentContainerStyle={styles.chipRow}
      >
        {APPROVAL_FILTERS.map((st) => {
          const active = statusFilter === st;
          return (
            <TouchableOpacity
              key={st}
              activeOpacity={0.8}
              onPress={() => setStatusFilter(st)}
              testID={`admin-filter-${st}`}
              style={[
                styles.filterPill,
                active
                  ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                  : {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.outlineVariant,
                    },
              ]}
            >
              <Text
                variant="labelMedium"
                style={{
                  color: active ? theme.colors.onPrimary : theme.colors.onSurfaceVariant,
                }}
              >
                {st === "ALL" ? t("common.all") : t(`enums.salonStatus.${st}`)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ErrorBanner message={apiErr} onRetry={() => void salonsQuery.refetch()} />

      {salonsQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={salonsQuery.data ?? []}
          keyExtractor={(item) => String(item.id)}
          onRefresh={() => void salonsQuery.refetch()}
          refreshing={salonsQuery.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const certSrc = resolveImageSource(item.registration_certificate_url);
            return (
              <Surface
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.outlineVariant,
                  },
                ]}
                elevation={0}
                testID={`admin-approval-card-${item.id}`}
              >
                <View style={styles.rowBetween}>
                  <Text
                    variant="titleMedium"
                    style={[styles.semi, styles.flex, { color: theme.colors.onSurface }]}
                  >
                    {item.name}
                  </Text>
                  <StatusChip status={item.status} domain="salon" />
                </View>

                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {item.address}, {item.city} · Tax ID: {item.tax_id}
                </Text>

                {certSrc ? (
                  <View style={[styles.certWrap, { borderColor: theme.colors.outlineVariant }]}>
                    <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {t("owner.registrationCert").toUpperCase()}
                    </Text>
                    <AppImage
                      uri={item.registration_certificate_url}
                      fallbackSource={getFallbackSalonImage(item.id)}
                      style={styles.certImage}
                      resizeMode="cover"
                      testID={`admin-cert-preview-${item.id}`}
                    />
                  </View>
                ) : null}

                {item.admin_note ? (
                  <Text variant="bodySmall" style={{ color: theme.colors.error }}>
                    {t("admin.adminNoteLabel")}: {item.admin_note}
                  </Text>
                ) : null}

                <View style={styles.actions}>
                  <Button
                    compact
                    mode="contained"
                    onPress={() =>
                      void reviewMutation.mutateAsync({ salonId: item.id, status: "APPROVED" })
                    }
                    style={styles.actionBtn}
                    testID={`admin-approve-salon-${item.id}`}
                  >
                    {t("admin.approve")}
                  </Button>
                  <Button
                    compact
                    mode="outlined"
                    onPress={() =>
                      setReviewTarget({ salon: item, status: "CHANGES_REQUESTED" })
                    }
                    style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                    testID={`admin-changes-salon-${item.id}`}
                  >
                    {t("admin.requestChanges")}
                  </Button>
                  <Button
                    compact
                    mode="outlined"
                    textColor={theme.colors.error}
                    onPress={() => setReviewTarget({ salon: item, status: "REJECTED" })}
                    style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                    testID={`admin-reject-salon-${item.id}`}
                  >
                    {t("admin.reject")}
                  </Button>
                </View>
              </Surface>
            );
          }}
          ListEmptyComponent={
            <EmptyState icon="shield-check-outline" title={t("admin.emptyQueue")} />
          }
        />
      )}

      <Portal>
        <Dialog visible={Boolean(reviewTarget)} onDismiss={() => setReviewTarget(null)}>
          {reviewTarget ? (
            <ReviewDialogBody
              target={reviewTarget}
              saving={reviewMutation.isPending}
              dialogError={
                reviewMutation.error ? normalizeApiError(reviewMutation.error).message : null
              }
              onDismiss={() => setReviewTarget(null)}
              onSubmit={async (note) => {
                try {
                  await reviewMutation.mutateAsync({
                    salonId: reviewTarget.salon.id,
                    status: reviewTarget.status,
                    admin_note: note,
                  });
                  setReviewTarget(null);
                } catch {
                  // Error surfaced via reviewMutation.error
                }
              }}
            />
          ) : null}
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  titleWrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  bold: { fontFamily: fontFamilies.bold, letterSpacing: -0.4 },
  semi: { fontFamily: fontFamilies.semiBold },
  flex: { flex: 1 },
  countPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  cogBtn: { margin: 0, width: 40, height: 40, borderRadius: 20, borderWidth: 1 },
  filterStrip: { minHeight: 40, maxHeight: 44, flexGrow: 0, flexShrink: 0, marginBottom: 10 },
  chipRow: { gap: 8, alignItems: "center" },
  filterPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 10, marginBottom: 10 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  certWrap: { gap: 6, padding: 10, borderRadius: 12, borderWidth: 1 },
  certImage: { width: "100%", height: 140, borderRadius: 10 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  actionBtn: { borderRadius: 10 },
  dialogBody: { gap: 10 },
});
