import React, { useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  Dialog,
  Portal,
  SegmentedButtons,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { AvatarBadge } from "@/components/AvatarBadge";
import { StatusChip } from "@/components/StatusChip";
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
      <Text variant="headlineSmall" style={styles.bold}>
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
              <Card style={styles.card} testID={`admin-mod-user-${item.id}`}>
                <Card.Content style={styles.rowBetween}>
                  <AvatarBadge name={item.full_name} size={38} tone="neutral" />
                  <View style={styles.flex}>
                    <Text variant="titleMedium" style={styles.bold}>
                      {item.full_name}
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {item.email}
                    </Text>
                    <View style={styles.chipRow}>
                      <Chip compact>{t(`enums.role.${item.role}`)}</Chip>
                      <Chip compact>
                        {item.is_active ? t("owner.active") : t("enums.salonStatus.SUSPENDED")}
                      </Chip>
                    </View>
                  </View>
                  <Button
                    compact
                    mode="outlined"
                    textColor={item.is_active ? theme.colors.error : undefined}
                    onPress={() =>
                      setTarget({ kind: "user", user: item, nextActive: !item.is_active })
                    }
                    testID={`moderate-user-${item.id}`}
                  >
                    {item.is_active ? t("admin.suspend") : t("admin.reactivate")}
                  </Button>
                </Card.Content>
              </Card>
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
              <Card style={styles.card} testID={`admin-mod-salon-${item.id}`}>
                <Card.Content style={styles.rowBetween}>
                  <View style={styles.flex}>
                    <Text variant="titleMedium" style={styles.bold}>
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
                      testID={`suspend-salon-${item.id}`}
                    >
                      {t("admin.suspend")}
                    </Button>
                  )}
                </Card.Content>
              </Card>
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
  bold: { fontWeight: "700" },
  tabs: { marginVertical: 10 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { borderRadius: 14, marginBottom: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  flex: { flex: 1, gap: 4 },
  chipRow: { flexDirection: "row", gap: 6, flexWrap: "wrap", marginTop: 2 },
  dialogBody: { gap: 10 },
});
