import React, { useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Dialog,
  Portal,
  SegmentedButtons,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { AvatarBadge } from "@/components/AvatarBadge";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { StatusChip } from "@/components/StatusChip";
import { fontFamilies } from "@/theme/tokens";
import type { Salon, User } from "@/types/models";
import {
  useAdminSalonsQuery,
  useAdminUsersQuery,
  useModerateUserMutation,
  useReviewSalonMutation,
} from "./useAdmin";

type ModerationTarget =
  | { kind: "user"; user: User; nextActive: boolean }
  | { kind: "salon"; salon: Salon; nextStatus: "SUSPENDED" | "APPROVED" };

function ModerationDialogBody({
  target,
  saving,
  dialogError,
  onDismiss,
  onConfirm,
}: {
  target: ModerationTarget;
  saving: boolean;
  dialogError: string | null;
  onDismiss: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState("");

  const label =
    target.kind === "user"
      ? target.user.full_name
      : target.salon.name;

  const isSuspending =
    (target.kind === "user" && !target.nextActive) ||
    (target.kind === "salon" && target.nextStatus === "SUSPENDED");

  return (
    <>
      <Dialog.Title>
        {isSuspending ? t("admin.suspend") : t("admin.reactivate")}
      </Dialog.Title>
      <Dialog.Content style={styles.dialogBody}>
        <ErrorBanner message={dialogError} />
        <Text variant="bodyMedium">{label}</Text>
        <TextInput
          label={t("admin.reasonLabel")}
          value={reason}
          onChangeText={setReason}
          mode="outlined"
          testID="moderation-reason-input"
        />
      </Dialog.Content>
      <Dialog.Actions>
        <Button onPress={onDismiss}>{t("common.cancel")}</Button>
        <Button
          mode="contained"
          loading={saving}
          onPress={() => void onConfirm(reason.trim())}
          testID="confirm-moderation-btn"
        >
          {t("common.confirm")}
        </Button>
      </Dialog.Actions>
    </>
  );
}

export function ModerationScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const [tab, setTab] = useState<"users" | "salons">("users");
  const [target, setTarget] = useState<ModerationTarget | null>(null);

  const usersQuery = useAdminUsersQuery();
  const salonsQuery = useAdminSalonsQuery("ALL");
  const moderateUser = useModerateUserMutation();
  const reviewSalon = useReviewSalonMutation();

  const apiErr = usersQuery.error
    ? normalizeApiError(usersQuery.error).message
    : salonsQuery.error
      ? normalizeApiError(salonsQuery.error).message
      : moderateUser.error
        ? normalizeApiError(moderateUser.error).message
        : reviewSalon.error
          ? normalizeApiError(reviewSalon.error).message
          : null;

  const handleConfirm = async (reason: string) => {
    if (!target) return;
    try {
      if (target.kind === "user") {
        await moderateUser.mutateAsync({
          userId: target.user.id,
          is_active: target.nextActive,
          reason: reason || undefined,
        });
      } else {
        await reviewSalon.mutateAsync({
          salonId: target.salon.id,
          status: target.nextStatus,
          admin_note: reason || undefined,
        });
      }
      setTarget(null);
    } catch {
      // Error surfaced via ErrorBanner
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text variant="headlineMedium" style={[styles.bold, { color: theme.colors.onSurface }]}>
        {t("admin.moderationTitle")}
      </Text>

      <SegmentedButtons
        value={tab}
        onValueChange={(v) => setTab(v as "users" | "salons")}
        buttons={[
          { value: "users", label: t("admin.usersTab"), testID: "admin-mod-tab-users" },
          { value: "salons", label: t("admin.salonsTab"), testID: "admin-mod-tab-salons" },
        ]}
        style={styles.tabs}
      />

      <ErrorBanner
        message={apiErr}
        onRetry={() => {
          void usersQuery.refetch();
          void salonsQuery.refetch();
        }}
      />

      {tab === "users" ? (
        usersQuery.isLoading ? (
          <ActivityIndicator size="large" style={styles.loader} />
        ) : (
          <FlatList
            data={usersQuery.data ?? []}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <Surface
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.outlineVariant,
                  },
                ]}
                elevation={0}
                testID={`admin-mod-user-${item.id}`}
              >
                <View style={styles.rowBetween}>
                  <AvatarBadge name={item.full_name} size={38} tone="neutral" />
                  <View style={styles.flex}>
                    <Text variant="titleMedium" style={styles.semi}>
                      {item.full_name}
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {item.email}
                    </Text>
                    <View style={styles.chipRow}>
                      <View
                        style={[
                          styles.tagPill,
                          {
                            backgroundColor: theme.colors.surfaceVariant,
                            borderColor: theme.colors.outlineVariant,
                          },
                        ]}
                      >
                        <Text variant="labelSmall" style={{ color: theme.colors.onSurface }}>
                          {t(`enums.role.${item.role}`)}
                        </Text>
                      </View>
                      <StatusChip
                        status={item.is_active ? "APPROVED" : "SUSPENDED"}
                        domain="salon"
                      />
                    </View>
                  </View>
                  <Button
                    compact
                    mode="outlined"
                    textColor={item.is_active ? theme.colors.error : theme.colors.onSurface}
                    onPress={() =>
                      setTarget({ kind: "user", user: item, nextActive: !item.is_active })
                    }
                    style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                    testID={`moderate-user-${item.id}`}
                  >
                    {item.is_active ? t("admin.suspend") : t("admin.reactivate")}
                  </Button>
                </View>
              </Surface>
            )}
            ListEmptyComponent={<EmptyState title={t("admin.emptyQueue")} />}
          />
        )
      ) : salonsQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={salonsQuery.data ?? []}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const suspended = item.status === "SUSPENDED";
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
                testID={`admin-mod-salon-${item.id}`}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flex}>
                    <Text variant="titleMedium" style={styles.semi}>
                      {item.name}
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {item.address}, {item.city}
                    </Text>
                    <View style={styles.chipRow}>
                      <StatusChip status={item.status} domain="salon" />
                    </View>
                  </View>
                  {suspended ? (
                    <Button
                      compact
                      mode="contained"
                      onPress={() =>
                        setTarget({ kind: "salon", salon: item, nextStatus: "APPROVED" })
                      }
                      style={styles.actionBtn}
                      testID={`reactivate-salon-${item.id}`}
                    >
                      {t("admin.reactivate")}
                    </Button>
                  ) : (
                    <Button
                      compact
                      mode="outlined"
                      textColor={theme.colors.error}
                      onPress={() =>
                        setTarget({ kind: "salon", salon: item, nextStatus: "SUSPENDED" })
                      }
                      style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                      testID={`suspend-salon-${item.id}`}
                    >
                      {t("admin.suspend")}
                    </Button>
                  )}
                </View>
              </Surface>
            );
          }}
          ListEmptyComponent={<EmptyState title={t("admin.emptyQueue")} />}
        />
      )}

      <Portal>
        <Dialog visible={Boolean(target)} onDismiss={() => setTarget(null)}>
          {target ? (
            <ModerationDialogBody
              target={target}
              saving={moderateUser.isPending || reviewSalon.isPending}
              dialogError={
                moderateUser.error
                  ? normalizeApiError(moderateUser.error).message
                  : reviewSalon.error
                    ? normalizeApiError(reviewSalon.error).message
                    : null
              }
              onDismiss={() => setTarget(null)}
              onConfirm={handleConfirm}
            />
          ) : null}
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  bold: { fontFamily: fontFamilies.bold, letterSpacing: -0.4 },
  semi: { fontFamily: fontFamilies.semiBold },
  tabs: { marginVertical: 10 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  flex: { flex: 1, gap: 4 },
  chipRow: { flexDirection: "row", gap: 6, flexWrap: "wrap", marginTop: 2, alignItems: "center" },
  tagPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  actionBtn: { borderRadius: 10 },
  dialogBody: { gap: 10 },
});
