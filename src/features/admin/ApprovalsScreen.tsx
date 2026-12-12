import React, { useState } from "react";
import { FlatList, Image, ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  Dialog,
  HelperText,
  IconButton,
  Portal,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { StatusChip } from "@/components/StatusChip";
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
          <Text variant="headlineSmall" style={styles.bold}>
            {t("admin.approvalsTitle")}
          </Text>
          <Chip compact>{(salonsQuery.data ?? []).length}</Chip>
        </View>
        <IconButton
          icon="cog-outline"
          onPress={() => router.push("/(admin)/profile")}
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
        {APPROVAL_FILTERS.map((st) => (
          <Chip
            key={st}
            selected={statusFilter === st}
            onPress={() => setStatusFilter(st)}
            testID={`admin-filter-${st}`}
          >
            {st === "ALL" ? t("common.all") : t(`enums.salonStatus.${st}`)}
          </Chip>
        ))}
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
          renderItem={({ item }) => (
            <Card style={styles.card} testID={`admin-approval-card-${item.id}`}>
              <Card.Content style={styles.cardBody}>
                <View style={styles.rowBetween}>
                  <Text variant="titleMedium" style={styles.bold}>
                    {item.name}
                  </Text>
                  <StatusChip status={item.status} domain="salon" />
                </View>

                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {item.address}, {item.city} · Tax ID: {item.tax_id}
                </Text>

                {item.registration_certificate_url ? (
                  <View style={[styles.certWrap, { borderColor: theme.colors.outlineVariant }]}>
                    <Text variant="labelSmall">{t("owner.registrationCert")}</Text>
                    <Image
                      source={{ uri: item.registration_certificate_url }}
                      style={styles.certImage}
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
                    testID={`admin-changes-salon-${item.id}`}
                  >
                    {t("admin.requestChanges")}
                  </Button>
                  <Button
                    compact
                    mode="outlined"
                    textColor={theme.colors.error}
                    onPress={() => setReviewTarget({ salon: item, status: "REJECTED" })}
                    testID={`admin-reject-salon-${item.id}`}
                  >
                    {t("admin.reject")}
                  </Button>
                </View>
              </Card.Content>
            </Card>
          )}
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
    marginBottom: 8,
  },
  titleWrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  bold: { fontWeight: "700" },
  filterStrip: { maxHeight: 42, marginBottom: 8 },
  chipRow: { gap: 8, alignItems: "center" },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { borderRadius: 16, marginBottom: 8 },
  cardBody: { gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  certWrap: { gap: 6, padding: 8, borderRadius: 12, borderWidth: 1 },
  certImage: { width: "100%", height: 140, borderRadius: 10 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  dialogBody: { gap: 10 },
});
