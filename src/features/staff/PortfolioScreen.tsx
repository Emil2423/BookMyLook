import React, { useState } from "react";
import { FlatList, Image, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  IconButton,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { resolveImageSource } from "@/assets/salonImages";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ImageUploadField } from "@/components/ImageUploadField";
import { useAuthStore } from "@/store/authStore";
import { fontFamilies } from "@/theme/tokens";
import type { LocalFileAsset } from "@/types/models";
import { JoinSalonScreen } from "./JoinSalonScreen";
import {
  useDeletePortfolioPhotoMutation,
  useStaffPortfolioQuery,
  useUploadPortfolioPhotoMutation,
} from "./useStaff";

export function PortfolioScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const staffProfile = user?.staff_profile ?? null;

  const [assets, setAssets] = useState<LocalFileAsset[]>([]);
  const [caption, setCaption] = useState("");

  const portfolioQuery = useStaffPortfolioQuery(Boolean(staffProfile));
  const uploadMutation = useUploadPortfolioPhotoMutation();
  const deleteMutation = useDeletePortfolioPhotoMutation();

  if (!staffProfile) {
    return <JoinSalonScreen />;
  }

  const handleUpload = async () => {
    if (assets.length === 0) return;
    try {
      await uploadMutation.mutateAsync({
        image: assets[0],
        caption: caption.trim() || undefined,
      });
      setAssets([]);
      setCaption("");
    } catch {
      // Error surfaced via uploadMutation.error
    }
  };

  const apiErr = portfolioQuery.error
    ? normalizeApiError(portfolioQuery.error).message
    : uploadMutation.error
      ? normalizeApiError(uploadMutation.error).message
      : deleteMutation.error
        ? normalizeApiError(deleteMutation.error).message
        : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text variant="headlineMedium" style={[styles.heading, { color: theme.colors.onSurface }]}>
        {t("tabs.staff.portfolio")}
      </Text>

      <Surface
        style={[
          styles.uploadCard,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
        ]}
        elevation={0}
      >
        <ImageUploadField
          label={t("staff.uploadPhoto")}
          assets={assets}
          multiple={false}
          onChange={setAssets}
          testID="portfolio-upload-picker"
        />
        <TextInput
          label={t("staff.caption")}
          value={caption}
          onChangeText={setCaption}
          mode="outlined"
          outlineStyle={{ borderRadius: 12 }}
          testID="portfolio-caption-input"
        />
        <Button
          mode="contained"
          disabled={assets.length === 0 || uploadMutation.isPending}
          loading={uploadMutation.isPending}
          onPress={() => void handleUpload()}
          style={{ borderRadius: 12 }}
          testID="upload-portfolio-btn"
        >
          {t("staff.uploadPhoto")}
        </Button>
      </Surface>

      <ErrorBanner message={apiErr} onRetry={() => void portfolioQuery.refetch()} />

      {portfolioQuery.isLoading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={portfolioQuery.data ?? []}
          keyExtractor={(item) => String(item.id)}
          onRefresh={() => void portfolioQuery.refetch()}
          refreshing={portfolioQuery.isRefetching}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const imgSrc = resolveImageSource(item.image_url);
            return (
              <Surface
                style={[
                  styles.photoCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.outlineVariant,
                  },
                ]}
                elevation={0}
                testID={`portfolio-photo-${item.id}`}
              >
                {imgSrc ? <Image source={imgSrc} style={styles.image} resizeMode="cover" /> : null}
                <View style={styles.photoRow}>
                  <Text variant="bodyMedium" style={styles.caption}>
                    {item.caption ?? ""}
                  </Text>
                  <IconButton
                    icon="delete-outline"
                    onPress={() => deleteMutation.mutate(item.id)}
                    testID={`delete-portfolio-${item.id}`}
                  />
                </View>
              </Surface>
            );
          }}
          ListEmptyComponent={<EmptyState title={t("staff.portfolioEmpty")} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  heading: { fontFamily: fontFamilies.bold, letterSpacing: -0.4, marginBottom: 12 },
  uploadCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 10, marginBottom: 12 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 12 },
  photoCard: {
    marginBottom: 10,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  image: { width: "100%", height: 180 },
  photoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 12, paddingVertical: 6 },
  caption: { flex: 1 },
});
