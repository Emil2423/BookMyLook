import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Dialog, Portal, Text, useTheme } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { getFallbackSalonImage } from "@/assets/salonImages";
import { AppImage } from "@/components/AppImage";
import { StarRating } from "@/components/StarRating";
import { fontFamilies } from "@/theme/tokens";
import type { StaffProfile } from "@/types/models";

interface StaffPortfolioModalProps {
  staff: StaffProfile | null;
  onDismiss: () => void;
}

export function StaffPortfolioModal({ staff, onDismiss }: StaffPortfolioModalProps) {
  const { t } = useTranslation();
  const theme = useTheme();

  if (!staff) return null;

  return (
    <Portal>
      <Dialog visible={Boolean(staff)} onDismiss={onDismiss}>
        <Dialog.Title>{staff.full_name}</Dialog.Title>
        <Dialog.Content style={styles.content}>
          <View style={styles.meta}>
            <Text variant="labelLarge" style={{ color: theme.colors.onSurfaceVariant }}>
              {staff.specialization}
            </Text>
            <StarRating rating={staff.avg_rating} />
          </View>
          {staff.bio ? <Text variant="bodyMedium">{staff.bio}</Text> : null}
          <Text variant="titleSmall" style={[styles.heading, { color: theme.colors.onSurface }]}>
            {t("salon.portfolio")}
          </Text>
          {staff.portfolio_photos && staff.portfolio_photos.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {staff.portfolio_photos.map((photo) => (
                <View key={photo.id} style={styles.photoCard}>
                  <AppImage
                    uri={photo.image_url}
                    fallbackSource={getFallbackSalonImage(photo.id)}
                    style={styles.photo}
                    resizeMode="cover"
                  />
                  {photo.caption ? (
                    <Text variant="bodySmall" style={styles.caption}>
                      {photo.caption}
                    </Text>
                  ) : null}
                </View>
              ))}
            </ScrollView>
          ) : (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {t("staff.portfolioEmpty")}
            </Text>
          )}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss} testID="close-portfolio-modal">
            {t("common.close")}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 10 },
  meta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heading: { fontFamily: fontFamilies.semiBold, marginTop: 4 },
  photoCard: { width: 164, marginRight: 10 },
  photo: { width: 164, height: 140, borderRadius: 12 },
  caption: { marginTop: 4 },
});
