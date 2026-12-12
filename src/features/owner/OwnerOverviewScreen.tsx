import React from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Button,
  Card,
  Chip,
  IconButton,
  Surface,
  Text,
  useTheme,
} from "react-native-paper";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { GenderBadge } from "@/components/GenderBadge";
import { NotificationsBell } from "@/components/NotificationsBell";
import { SectionHeader } from "@/components/SectionHeader";
import { StatusChip } from "@/components/StatusChip";
import { useNotificationsQuery } from "@/features/notifications/useNotifications";
import { useActiveOwnerSalon } from "./useOwner";

export function OwnerOverviewScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { salonsQuery, salons, activeSalon, isSuspended, setSelectedSalonId } =
    useActiveOwnerSalon();
  const notificationsQuery = useNotificationsQuery();

  const unreadCount = (notificationsQuery.data ?? []).filter((n) => !n.is_read).length;

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>
          {t("tabs.owner.overview")}
        </Text>
        <View style={styles.headerActions}>
          <IconButton
            icon="cog-outline"
            onPress={() => router.push("/(owner)/profile")}
            testID="owner-profile-btn"
            accessibilityLabel={t("profile.title")}
          />
          <NotificationsBell
            unreadCount={unreadCount}
            onPress={() => router.push("/(owner)/notifications")}
          />
        </View>
      </View>

      <ErrorBanner
        message={salonsQuery.error ? normalizeApiError(salonsQuery.error).message : null}
        onRetry={() => void salonsQuery.refetch()}
      />

      {salonsQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : salons.length === 0 ? (
        <Surface
          style={[
            styles.emptyWrap,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
          ]}
          elevation={1}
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
            {salons.map((salon) => (
              <Chip
                key={salon.id}
                selected={activeSalon?.id === salon.id}
                onPress={() => setSelectedSalonId(salon.id)}
                testID={`owner-salon-chip-${salon.id}`}
              >
                {salon.name}
              </Chip>
            ))}
          </ScrollView>

          {activeSalon ? (
            <Card style={styles.card}>
              {activeSalon.cover_photo_url ? (
                <Image
                  source={{ uri: activeSalon.cover_photo_url }}
                  style={styles.coverBanner}
                />
              ) : null}
              <Card.Content style={styles.cardBody}>
                <View style={styles.rowBetween}>
                  <Text variant="titleLarge" style={styles.title}>
                    {activeSalon.name}
                  </Text>
                  <StatusChip status={activeSalon.status} domain="salon" />
                </View>

                <View style={styles.badgeRow}>
                  <GenderBadge value={activeSalon.gender_type} />
                  {activeSalon.invite_code ? (
                    <Chip compact icon="key-outline">
                      {activeSalon.invite_code}
                    </Chip>
                  ) : null}
                </View>

                <View style={styles.infoLine}>
                  <MaterialCommunityIcons
                    name="map-marker-outline"
                    size={15}
                    color={theme.colors.onSurfaceVariant}
                  />
                  <Text variant="bodyMedium" style={styles.flex}>
                    {activeSalon.address}, {activeSalon.city}
                  </Text>
                </View>

                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {activeSalon.phone} · {activeSalon.email} · Tax ID: {activeSalon.tax_id}
                </Text>

                {(activeSalon.status === "CHANGES_REQUESTED" ||
                  activeSalon.status === "REJECTED") &&
                activeSalon.admin_note ? (
                  <Surface
                    style={[
                      styles.banner,
                      { backgroundColor: theme.colors.errorContainer },
                    ]}
                    elevation={0}
                  >
                    <Text
                      variant="labelLarge"
                      style={{ color: theme.colors.onErrorContainer, fontWeight: "700" }}
                    >
                      {t("owner.adminNoteLabel")}
                    </Text>
                    <Text
                      variant="bodyMedium"
                      style={{ color: theme.colors.onErrorContainer }}
                    >
                      {activeSalon.admin_note}
                    </Text>
                  </Surface>
                ) : null}

                {isSuspended ? (
                  <Surface
                    style={[
                      styles.banner,
                      { backgroundColor: theme.colors.errorContainer },
                    ]}
                    elevation={0}
                  >
                    <Text
                      variant="bodyMedium"
                      style={{ color: theme.colors.onErrorContainer }}
                    >
                      {t("owner.suspendedLockBanner")}
                    </Text>
                  </Surface>
                ) : null}

                <View style={styles.actions}>
                  <Button
                    mode="contained"
                    icon="pencil-outline"
                    disabled={isSuspended}
                    onPress={() =>
                      router.push({
                        pathname: "/(owner)/salon-form",
                        params: { salonId: String(activeSalon.id) },
                      })
                    }
                    testID="edit-salon-btn"
                  >
                    {t("owner.editSalon")}
                  </Button>
                  <Button
                    mode="outlined"
                    icon="store-plus-outline"
                    onPress={() => router.push("/(owner)/salon-form")}
                    testID="register-another-salon-btn"
                  >
                    {t("owner.registerSalon")}
                  </Button>
                </View>
              </Card.Content>
            </Card>
          ) : null}

          <Surface
            style={[
              styles.shortcutsCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
            ]}
            elevation={1}
          >
            <SectionHeader title={t("owner.quickActions")} />
            <View style={styles.shortcutsGrid}>
              <Button
                mode="contained-tonal"
                icon="calendar-month-outline"
                style={styles.shortcutBtn}
                onPress={() => router.push("/(owner)/calendar")}
              >
                {t("tabs.owner.calendar")}
              </Button>
              <Button
                mode="contained-tonal"
                icon="scissors-cutting"
                style={styles.shortcutBtn}
                onPress={() => router.push("/(owner)/services")}
              >
                {t("tabs.owner.services")}
              </Button>
              <Button
                mode="contained-tonal"
                icon="account-group-outline"
                style={styles.shortcutBtn}
                onPress={() => router.push("/(owner)/staff")}
              >
                {t("tabs.owner.staff")}
              </Button>
              <Button
                mode="contained-tonal"
                icon="chart-bar"
                style={styles.shortcutBtn}
                onPress={() => router.push("/(owner)/analytics")}
              >
                {t("tabs.owner.analytics")}
              </Button>
            </View>
          </Surface>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerActions: { flexDirection: "row", alignItems: "center" },
  title: { fontWeight: "800", flex: 1 },
  loader: { marginTop: 40 },
  emptyWrap: { padding: 24, borderRadius: 20, borderWidth: 1, gap: 12, alignItems: "center" },
  chipRow: { gap: 8, paddingVertical: 4 },
  card: { borderRadius: 18 },
  coverBanner: {
    width: "100%",
    height: 150,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  cardBody: { gap: 10, paddingTop: 14 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  badgeRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" },
  infoLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  flex: { flex: 1 },
  banner: { padding: 12, borderRadius: 12, gap: 4 },
  actions: { flexDirection: "row", gap: 10, flexWrap: "wrap", marginTop: 4 },
  shortcutsCard: { padding: 16, borderRadius: 18, borderWidth: 1, gap: 12 },
  shortcutsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  shortcutBtn: { minWidth: "47%", flexGrow: 1 },
});
