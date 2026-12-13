import React, { useState } from "react";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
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
import { StarRating } from "@/components/StarRating";
import { StatusChip } from "@/components/StatusChip";
import { ScalePressable } from "@/components/motion";
import { brandColors, fontFamilies } from "@/theme/tokens";
import type { ReviewModerationStatus } from "@/types/enums";
import type { FlaggedReview, Salon, User } from "@/types/models";
import {
  useAdminFlaggedReviewsQuery,
  useAdminSalonsQuery,
  useAdminUsersQuery,
  useModerateFlaggedReviewMutation,
  useModerateUserMutation,
  useReviewSalonMutation,
} from "./useAdmin";

type ModerationTarget =
  | { kind: "user"; user: User; nextActive: boolean }
  | { kind: "salon"; salon: Salon; nextStatus: "SUSPENDED" | "APPROVED" }
  | { kind: "review"; review: FlaggedReview; nextStatus: "OK" | "HIDDEN" };

const REVIEW_FILTERS: (ReviewModerationStatus | "ALL")[] = [
  "PENDING_REVIEW",
  "HIDDEN",
  "OK",
  "ALL",
];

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
      : target.kind === "salon"
        ? target.salon.name
        : `${target.review.salon_name} · ${target.review.rating}★`;

  const dialogTitle =
    target.kind === "review"
      ? target.nextStatus === "HIDDEN"
        ? t("admin.hideReview")
        : t("admin.approveReview")
      : (target.kind === "user" && !target.nextActive) ||
          (target.kind === "salon" && target.nextStatus === "SUSPENDED")
        ? t("admin.suspend")
        : t("admin.reactivate");

  return (
    <>
      <Dialog.Title>{dialogTitle}</Dialog.Title>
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
  const [tab, setTab] = useState<"users" | "salons" | "reviews">("users");
  const [reviewFilter, setReviewFilter] = useState<ReviewModerationStatus | "ALL">("PENDING_REVIEW");
  const [target, setTarget] = useState<ModerationTarget | null>(null);

  const usersQuery = useAdminUsersQuery();
  const salonsQuery = useAdminSalonsQuery("ALL");
  const flaggedReviewsQuery = useAdminFlaggedReviewsQuery(reviewFilter);
  const moderateUser = useModerateUserMutation();
  const reviewSalon = useReviewSalonMutation();
  const moderateFlaggedReview = useModerateFlaggedReviewMutation();

  const apiErr = usersQuery.error
    ? normalizeApiError(usersQuery.error).message
    : salonsQuery.error
      ? normalizeApiError(salonsQuery.error).message
      : flaggedReviewsQuery.error
        ? normalizeApiError(flaggedReviewsQuery.error).message
        : moderateUser.error
          ? normalizeApiError(moderateUser.error).message
          : reviewSalon.error
            ? normalizeApiError(reviewSalon.error).message
            : moderateFlaggedReview.error
              ? normalizeApiError(moderateFlaggedReview.error).message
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
      } else if (target.kind === "salon") {
        await reviewSalon.mutateAsync({
          salonId: target.salon.id,
          status: target.nextStatus,
          admin_note: reason || undefined,
        });
      } else {
        await moderateFlaggedReview.mutateAsync({
          reviewId: target.review.review_id,
          moderation_status: target.nextStatus,
          note: reason || undefined,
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
        onValueChange={(v) => setTab(v as "users" | "salons" | "reviews")}
        buttons={[
          { value: "users", label: t("admin.usersTab"), testID: "admin-mod-tab-users" },
          { value: "salons", label: t("admin.salonsTab"), testID: "admin-mod-tab-salons" },
          { value: "reviews", label: t("admin.flaggedReviewsTab"), testID: "admin-mod-tab-reviews" },
        ]}
        style={styles.tabs}
      />

      <ErrorBanner
        message={apiErr}
        onRetry={() => {
          void usersQuery.refetch();
          void salonsQuery.refetch();
          void flaggedReviewsQuery.refetch();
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
      ) : tab === "salons" ? (
        salonsQuery.isLoading ? (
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
        )
      ) : (
        <View style={styles.flexContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterBar}
            contentContainerStyle={styles.filterRow}
          >
            {REVIEW_FILTERS.map((st) => {
              const selected = reviewFilter === st;
              return (
                <ScalePressable
                  key={st}
                  haptic="selection"
                  scaleTo={0.96}
                  onPress={() => setReviewFilter(st)}
                  testID={`flagged-filter-${st}`}
                >
                  <View
                    style={[
                      styles.filterPill,
                      selected
                        ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                        : {
                            backgroundColor: theme.colors.surfaceVariant,
                            borderColor: theme.colors.outlineVariant,
                          },
                    ]}
                  >
                    <Text
                      variant="labelSmall"
                      style={[
                        styles.semi,
                        { color: selected ? theme.colors.onPrimary : theme.colors.onSurfaceVariant },
                      ]}
                    >
                      {st === "ALL" ? t("common.all") : t(`enums.reviewModerationStatus.${st}`)}
                    </Text>
                  </View>
                </ScalePressable>
              );
            })}
          </ScrollView>

          {flaggedReviewsQuery.isLoading ? (
            <ActivityIndicator size="large" style={styles.loader} />
          ) : (
            <FlatList
              data={flaggedReviewsQuery.data ?? []}
              keyExtractor={(item) => String(item.review_id)}
              contentContainerStyle={styles.list}
              renderItem={({ item }) => {
                const flags: string[] = [];
                if (item.is_toxic) flags.push(t("admin.flagToxic"));
                if (item.is_spam) flags.push(t("admin.flagSpam"));
                if (item.rating_mismatch) flags.push(t("admin.flagMismatch"));

                const flagColor = theme.dark ? "#FCA5A5" : brandColors.danger;
                const flagBg = theme.dark ? "#2F1010" : "#FEF2F2";
                const flagBorder = theme.dark ? "#6B2222" : "#FECACA";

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
                    testID={`admin-flagged-review-${item.review_id}`}
                  >
                    <View style={styles.reviewTopRow}>
                      <View style={styles.flex}>
                        <Text variant="titleMedium" style={styles.semi}>
                          {item.salon_name}
                        </Text>
                        <StarRating rating={item.rating} />
                      </View>
                      <StatusChip status={item.moderation_status} domain="reviewModeration" />
                    </View>

                    <View style={styles.chipRow}>
                      {flags.map((flagLabel) => (
                        <View
                          key={flagLabel}
                          style={[
                            styles.flagPill,
                            { backgroundColor: flagBg, borderColor: flagBorder },
                          ]}
                        >
                          <MaterialCommunityIcons
                            name="shield-alert-outline"
                            size={12}
                            color={flagColor}
                          />
                          <Text variant="labelSmall" style={{ color: flagColor }}>
                            {flagLabel}
                          </Text>
                        </View>
                      ))}
                      <View
                        style={[
                          styles.tagPill,
                          {
                            backgroundColor: theme.colors.surfaceVariant,
                            borderColor: theme.colors.outlineVariant,
                          },
                        ]}
                      >
                        <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                          {t(`enums.reviewSentiment.${item.sentiment}`)}
                        </Text>
                      </View>
                    </View>

                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
                      “{item.comment}”
                    </Text>

                    {item.reason ? (
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {t("admin.aiReasonLabel")}: {item.reason}
                      </Text>
                    ) : null}

                    <View style={styles.reviewActionsRow}>
                      {item.moderation_status !== "OK" ? (
                        <Button
                          compact
                          mode="outlined"
                          icon="check-decagram-outline"
                          onPress={() =>
                            setTarget({ kind: "review", review: item, nextStatus: "OK" })
                          }
                          style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                          testID={`approve-review-${item.review_id}`}
                        >
                          {t("admin.approveReview")}
                        </Button>
                      ) : null}
                      {item.moderation_status !== "HIDDEN" ? (
                        <Button
                          compact
                          mode="outlined"
                          icon="eye-off-outline"
                          textColor={theme.colors.error}
                          onPress={() =>
                            setTarget({ kind: "review", review: item, nextStatus: "HIDDEN" })
                          }
                          style={[styles.actionBtn, { borderColor: theme.colors.outlineVariant }]}
                          testID={`hide-review-${item.review_id}`}
                        >
                          {t("admin.hideReview")}
                        </Button>
                      ) : null}
                    </View>
                  </Surface>
                );
              }}
              ListEmptyComponent={<EmptyState title={t("admin.noFlaggedReviews")} />}
            />
          )}
        </View>
      )}

      <Portal>
        <Dialog visible={Boolean(target)} onDismiss={() => setTarget(null)}>
          {target ? (
            <ModerationDialogBody
              target={target}
              saving={
                moderateUser.isPending || reviewSalon.isPending || moderateFlaggedReview.isPending
              }
              dialogError={
                moderateUser.error
                  ? normalizeApiError(moderateUser.error).message
                  : reviewSalon.error
                    ? normalizeApiError(reviewSalon.error).message
                    : moderateFlaggedReview.error
                      ? normalizeApiError(moderateFlaggedReview.error).message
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
  flexContainer: { flex: 1 },
  bold: { fontFamily: fontFamilies.bold, letterSpacing: -0.4 },
  semi: { fontFamily: fontFamilies.semiBold },
  tabs: { marginVertical: 10 },
  filterBar: { maxHeight: 40, marginBottom: 10 },
  filterRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  filterPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 10 },
  card: { padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 8, gap: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  reviewTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 10 },
  flex: { flex: 1, gap: 4 },
  chipRow: { flexDirection: "row", gap: 6, flexWrap: "wrap", marginTop: 2, alignItems: "center" },
  tagPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  flagPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  reviewActionsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  actionBtn: { borderRadius: 10 },
  dialogBody: { gap: 10 },
});
