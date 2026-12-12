import React from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Button,
  IconButton,
  Surface,
  Text,
  useTheme,
} from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { resolveImageSource } from "@/assets/salonImages";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { GenderBadge } from "@/components/GenderBadge";
import { NotificationsBell } from "@/components/NotificationsBell";
import { SectionHeader } from "@/components/SectionHeader";
import { StatusChip } from "@/components/StatusChip";
import {
  BookingCardSkeleton,
  FadeSlideIn,
  ResponsiveContainer,
  SalonCardSkeleton,
  ScalePressable,
} from "@/components/motion";
import { useNotificationsQuery } from "@/features/notifications/useNotifications";
import { fontFamilies, shadows } from "@/theme/tokens";
import { useActiveOwnerSalon } from "./useOwner";

export function OwnerOverviewScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { salonsQuery, salons, activeSalon, isSuspended, setSelectedSalonId } =
    useActiveOwnerSalon();
  const notificationsQuery = useNotificationsQuery();

  const unreadCount = (notificationsQuery.data ?? []).filter((n) => !n.is_read).length;
  const coverSrc = resolveImageSource(activeSalon?.cover_photo_url);

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.scrollContent}
    >
      <ResponsiveContainer maxWidth={820} style={styles.container}>
        <FadeSlideIn distance={8}>
          <View style={styles.header}>
            <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onSurface }]}>
              {t("tabs.owner.overview")}
            </Text>
            <View style={styles.headerActions}>
              <IconButton
                icon="cog-outline"
                size={20}
                iconColor={theme.colors.onSurface}
                containerColor={theme.colors.surface}
                onPress={() => router.push("/(owner)/profile")}
                style={[styles.cogBtn, { borderColor: theme.colors.outlineVariant }]}
                testID="owner-profile-btn"
                accessibilityLabel={t("profile.title")}
              />
              <NotificationsBell
                unreadCount={unreadCount}
                onPress={() => router.push("/(owner)/notifications")}
              />
            </View>
          </View>
        </FadeSlideIn>

        <ErrorBanner
          message={salonsQuery.error ? normalizeApiError(salonsQuery.error).message : null}
          onRetry={() => void salonsQuery.refetch()}
        />

        {salonsQuery.isLoading ? (
          <View style={styles.container}>
            <SalonCardSkeleton />
            <BookingCardSkeleton />
          </View>
        ) : salons.length === 0 ? (
          <Surface
            style={[
              styles.emptyWrap,
              shadows.card,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
            ]}
            elevation={0}
          >
            <EmptyState
              icon="store-plus-outline"
              title={t("owner.emptySalonTitle")}
              subtitle={t("owner.emptySalonSubtitle")}
            />
            <Button
              mode="contained"
              icon="plus"
              onPress={() => router.push("/(owner)/salon-form")}
              style={styles.btn}
              testID="register-salon-btn"
            >
              {t("owner.registerSalon")}
            </Button>
          </Surface>
        ) : (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {salons.map((salon) => {
                const selected = activeSalon?.id === salon.id;
                return (
                  <ScalePressable
                    key={salon.id}
                    haptic="selection"
                    scaleTo={0.95}
                    onPress={() => setSelectedSalonId(salon.id)}
                    testID={`owner-salon-chip-${salon.id}`}
                  >
                    <View
                      style={[
                        styles.salonPill,
                        selected
                          ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                          : {
                              backgroundColor: theme.colors.surface,
                              borderColor: theme.colors.outlineVariant,
                            },
                      ]}
                    >
                      <Text
                        variant="labelLarge"
                        style={{
                          color: selected ? theme.colors.onPrimary : theme.colors.onSurfaceVariant,
                        }}
                      >
                        {salon.name}
                      </Text>
                    </View>
                  </ScalePressable>
                );
              })}
            </ScrollView>

            {activeSalon ? (
              <FadeSlideIn delay={50} distance={12}>
                <Surface
                  style={[
                    styles.heroCard,
                    shadows.card,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.outlineVariant,
                    },
                  ]}
                  elevation={0}
                >
                  {coverSrc ? (
                    <View style={styles.coverBox}>
                      <Image source={coverSrc} style={styles.coverBanner} resizeMode="cover" />
                      <LinearGradient
                        colors={["transparent", "rgba(15, 15, 18, 0.36)"]}
                        locations={[0.5, 1]}
                        style={styles.coverScrim}
                        pointerEvents="none"
                      />
                    </View>
                  ) : null}
                  <View style={styles.cardBody}>
                    <View style={styles.rowBetween}>
                      <Text
                        variant="titleLarge"
                        style={[styles.semi, styles.flex, { color: theme.colors.onSurface }]}
                      >
                        {activeSalon.name}
                      </Text>
                      <StatusChip status={activeSalon.status} domain="salon" />
                    </View>

                    <View style={styles.badgeRow}>
                      <GenderBadge value={activeSalon.gender_type} />
                      {activeSalon.invite_code ? (
                        <View
                          style={[
                            styles.codeBadge,
                            {
                              backgroundColor: theme.colors.surfaceVariant,
                              borderColor: theme.colors.outlineVariant,
                            },
                          ]}
                        >
                          <MaterialCommunityIcons
                            name="key-outline"
                            size={13}
                            color={theme.colors.onSurfaceVariant}
                          />
                          <Text variant="labelSmall" style={{ color: theme.colors.onSurface }}>
                            {activeSalon.invite_code}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.infoLine}>
                      <MaterialCommunityIcons
                        name="map-marker-outline"
                        size={15}
                        color={theme.colors.onSurfaceVariant}
                      />
                      <Text variant="bodyMedium" style={[styles.flex, { color: theme.colors.onSurfaceVariant }]}>
                        {activeSalon.address}, {activeSalon.city}
                      </Text>
                    </View>

                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      {activeSalon.phone} · {activeSalon.email} · Tax ID: {activeSalon.tax_id}
                    </Text>

                    {(activeSalon.status === "CHANGES_REQUESTED" ||
                      activeSalon.status === "REJECTED") &&
                    activeSalon.admin_note ? (
                      <View
                        style={[
                          styles.banner,
                          {
                            backgroundColor: theme.colors.errorContainer,
                            borderColor: theme.colors.outlineVariant,
                          },
                        ]}
                      >
                        <Text
                          variant="labelLarge"
                          style={[styles.semi, { color: theme.colors.onErrorContainer }]}
                        >
                          {t("owner.adminNoteLabel")}
                        </Text>
                        <Text variant="bodyMedium" style={{ color: theme.colors.onErrorContainer }}>
                          {activeSalon.admin_note}
                        </Text>
                      </View>
                    ) : null}

                    {isSuspended ? (
                      <View
                        style={[
                          styles.banner,
                          {
                            backgroundColor: theme.colors.errorContainer,
                            borderColor: theme.colors.outlineVariant,
                          },
                        ]}
                      >
                        <Text variant="bodyMedium" style={{ color: theme.colors.onErrorContainer }}>
                          {t("owner.suspendedLockBanner")}
                        </Text>
                      </View>
                    ) : null}

                    <View style={styles.actions}>
                      <Button
                        mode="outlined"
                        icon="pencil-outline"
                        disabled={isSuspended}
                        onPress={() =>
                          router.push({
                            pathname: "/(owner)/salon-form",
                            params: { salonId: String(activeSalon.id) },
                          })
                        }
                        style={[styles.btn, { borderColor: theme.colors.outlineVariant }]}
                        testID="edit-salon-btn"
                      >
                        {t("owner.editSalon")}
                      </Button>
                      <Button
                        mode="contained"
                        icon="store-plus-outline"
                        onPress={() => router.push("/(owner)/salon-form")}
                        style={styles.btn}
                        testID="register-another-salon-btn"
                      >
                        {t("owner.registerSalon")}
                      </Button>
                    </View>
                  </View>
                </Surface>
              </FadeSlideIn>
            ) : null}

            <FadeSlideIn delay={100} distance={12}>
              <View style={styles.shortcutsBlock}>
                <SectionHeader title={t("owner.quickActions")} />
                <View style={styles.shortcutsGrid}>
                  {[
                    { label: t("tabs.owner.calendar"), icon: "calendar-month-outline" as const, route: "/(owner)/calendar" },
                    { label: t("tabs.owner.services"), icon: "scissors-cutting" as const, route: "/(owner)/services" },
                    { label: t("tabs.owner.staff"), icon: "account-group-outline" as const, route: "/(owner)/staff" },
                    { label: t("tabs.owner.analytics"), icon: "chart-bar" as const, route: "/(owner)/analytics" },
                  ].map((sc) => (
                    <ScalePressable
                      key={sc.route}
                      haptic="selection"
                      scaleTo={0.96}
                      onPress={() => router.push(sc.route as never)}
                      style={styles.shortcutPressable}
                    >
                      <View
                        style={[
                          styles.shortcutTile,
                          shadows.card,
                          {
                            backgroundColor: theme.colors.surface,
                            borderColor: theme.colors.outlineVariant,
                          },
                        ]}
                      >
                        <View style={[styles.shortcutIconBox, { backgroundColor: theme.colors.surfaceVariant }]}>
                          <MaterialCommunityIcons name={sc.icon} size={20} color={theme.colors.onSurface} />
                        </View>
                        <Text variant="titleSmall" style={[styles.semi, { color: theme.colors.onSurface }]}>
                          {sc.label}
                        </Text>
                      </View>
                    </ScalePressable>
                  ))}
                </View>
              </View>
            </FadeSlideIn>
          </>
        )}
      </ResponsiveContainer>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 32 },
  container: { gap: 14 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.4, flex: 1 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  cogBtn: { margin: 0, width: 40, height: 40, borderRadius: 20, borderWidth: 1 },
  emptyWrap: { padding: 24, borderRadius: 18, borderWidth: 1, gap: 12, alignItems: "center" },
  chipRow: { gap: 8, paddingVertical: 2 },
  salonPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  heroCard: { borderRadius: 20, borderWidth: 1, overflow: "hidden" },
  coverBox: { width: "100%", aspectRatio: 16 / 9, maxHeight: 240, position: "relative" },
  coverBanner: { width: "100%", height: "100%" },
  coverScrim: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  cardBody: { padding: 16, gap: 10 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  semi: { fontFamily: fontFamilies.semiBold },
  badgeRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" },
  codeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  infoLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  flex: { flex: 1 },
  banner: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 4 },
  actions: { flexDirection: "row", gap: 10, flexWrap: "wrap", marginTop: 4 },
  btn: { borderRadius: 12 },
  shortcutsBlock: { gap: 10 },
  shortcutsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  shortcutPressable: { minWidth: "47%", flexGrow: 1 },
  shortcutTile: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  shortcutIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
