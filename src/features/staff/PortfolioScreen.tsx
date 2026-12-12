import React, { useState } from "react";
import { FlatList, Image, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  IconButton,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { useTranslation } from "react-i18next";
import { normalizeApiError } from "@/api/errors";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ImageUploadField } from "@/components/ImageUploadField";
import { useAuthStore } from "@/store/authStore";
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
      <Text variant="headlineSmall" style={styles.heading}>
        {t("tabs.staff.portfolio")}
      </Text>

      <Surface style={styles.uploadCard} elevation={1}>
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
          testID="portfolio-caption-input"
        />
        <Button
          mode="contained"
          disabled={assets.length === 0 || uploadMutation.isPending}
          loading={uploadMutation.isPending}
          onPress={() => void handleUpload()}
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
          renderItem={({ item }) => (
            <Card style={styles.photoCard} testID={`portfolio-photo-${item.id}`}>
              <Image source={{ uri: item.image_url }} style={styles.image} />
              <Card.Content style={styles.photoRow}>
                <Text variant="bodyMedium" style={styles.caption}>
                  {item.caption ?? ""}
                </Text>
                <IconButton
                  icon="delete-outline"
                  onPress={() => deleteMutation.mutate(item.id)}
                  testID={`delete-portfolio-${item.id}`}
                />
              </Card.Content>
            </Card>
          )}
          ListEmptyComponent={<EmptyState title={t("staff.portfolioEmpty")} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  heading: { fontWeight: "700", marginBottom: 12 },
  uploadCard: { padding: 14, borderRadius: 14, gap: 10, marginBottom: 12 },
  loader: { marginTop: 40 },
  list: { paddingBottom: 24, gap: 12 },
  photoCard: { marginBottom: 10, borderRadius: 14 },
  image: { width: "100%", height: 180, borderTopLeftRadius: 14, borderTopRightRadius: 14 },
  photoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  caption: { flex: 1 },
});
