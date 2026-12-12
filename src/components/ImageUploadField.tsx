import React, { useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Button, HelperText, IconButton, Text } from "react-native-paper";
import { useTranslation } from "react-i18next";
import type { LocalFileAsset } from "@/types/models";

interface ImageUploadFieldProps {
  label: string;
  assets: LocalFileAsset[];
  multiple?: boolean;
  onChange: (assets: LocalFileAsset[]) => void;
  testID?: string;
}

export function ImageUploadField({
  label,
  assets,
  multiple = false,
  onChange,
  testID,
}: ImageUploadFieldProps) {
  const { t } = useTranslation();
  const [permError, setPermError] = useState<string | null>(null);

  const pickFromLibrary = async () => {
    setPermError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== "granted") {
      setPermError(t("common.galleryPermissionDenied"));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: multiple,
      quality: 0.8,
    });
    if (!result.canceled && result.assets.length > 0) {
      const picked: LocalFileAsset[] = result.assets.map((a, idx) => ({
        uri: a.uri,
        name: a.fileName ?? `image-${Date.now()}-${idx}.jpg`,
        type: a.mimeType ?? "image/jpeg",
      }));
      onChange(multiple ? [...assets, ...picked] : [picked[0]]);
    }
  };

  return (
    <View style={styles.wrapper} testID={testID}>
      <Text variant="labelLarge" style={styles.label}>
        {label}
      </Text>
      <View style={styles.actions}>
        <Button mode="outlined" icon="image" onPress={() => void pickFromLibrary()}>
          {t("common.chooseFromLibrary")}
        </Button>
      </View>
      {permError ? (
        <HelperText type="error" visible>
          {permError}
        </HelperText>
      ) : null}
      {assets.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.previewRow}>
          {assets.map((asset, idx) => (
            <View key={`${asset.uri}-${idx}`} style={styles.thumbBox}>
              <Image source={{ uri: asset.uri }} style={styles.thumb} />
              <IconButton
                icon="close-circle"
                size={18}
                style={styles.removeBtn}
                onPress={() => onChange(assets.filter((_, i) => i !== idx))}
              />
            </View>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginVertical: 8 },
  label: { marginBottom: 6 },
  actions: { flexDirection: "row", gap: 8 },
  previewRow: { marginTop: 8 },
  thumbBox: { position: "relative", marginRight: 10 },
  thumb: { width: 76, height: 76, borderRadius: 10 },
  removeBtn: { position: "absolute", top: -8, right: -8, margin: 0 },
});
