import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Dialog, Portal, TextInput } from "react-native-paper";
import { useTranslation } from "react-i18next";
import type { SalonFilterParams } from "@/types/models";

interface FilterSheetProps {
  visible: boolean;
  filters: SalonFilterParams;
  onDismiss: () => void;
  onApply: (next: Partial<SalonFilterParams>) => void;
  onClear: () => void;
}

function FilterDialogContent({
  filters,
  onDismiss,
  onApply,
  onClear,
}: Omit<FilterSheetProps, "visible">) {
  const { t } = useTranslation();
  const [city, setCity] = useState(filters.city ?? "");
  const [radiusKm, setRadiusKm] = useState(filters.radius_km ? String(filters.radius_km) : "");
  const [minRating, setMinRating] = useState(filters.min_rating ? String(filters.min_rating) : "");
  const [minPrice, setMinPrice] = useState(
    filters.min_price !== undefined ? String(filters.min_price) : "",
  );
  const [maxPrice, setMaxPrice] = useState(
    filters.max_price !== undefined ? String(filters.max_price) : "",
  );

  const handleApply = () => {
    onApply({
      city: city.trim() || undefined,
      radius_km: radiusKm ? Number(radiusKm) : undefined,
      min_rating: minRating ? Number(minRating) : undefined,
      min_price: minPrice ? Number(minPrice) : undefined,
      max_price: maxPrice ? Number(maxPrice) : undefined,
    });
    onDismiss();
  };

  return (
    <Dialog visible onDismiss={onDismiss}>
      <Dialog.Title>{t("explore.filtersTitle")}</Dialog.Title>
      <Dialog.Content style={styles.content}>
        <TextInput
          label={t("explore.city")}
          value={city}
          onChangeText={setCity}
          mode="outlined"
          testID="filter-city-input"
        />
        <View style={styles.row}>
          <TextInput
            label={t("explore.minPrice")}
            value={minPrice}
            onChangeText={setMinPrice}
            keyboardType="numeric"
            mode="outlined"
            style={styles.half}
            testID="filter-min-price-input"
          />
          <TextInput
            label={t("explore.maxPrice")}
            value={maxPrice}
            onChangeText={setMaxPrice}
            keyboardType="numeric"
            mode="outlined"
            style={styles.half}
            testID="filter-max-price-input"
          />
        </View>
        <View style={styles.row}>
          <TextInput
            label={t("explore.minRating")}
            value={minRating}
            onChangeText={setMinRating}
            keyboardType="numeric"
            mode="outlined"
            style={styles.half}
            testID="filter-min-rating-input"
          />
          <TextInput
            label={t("explore.radiusKm")}
            value={radiusKm}
            onChangeText={setRadiusKm}
            keyboardType="numeric"
            mode="outlined"
            style={styles.half}
            testID="filter-radius-input"
          />
        </View>
      </Dialog.Content>
      <Dialog.Actions>
        <Button
          onPress={() => {
            onClear();
            onDismiss();
          }}
        >
          {t("common.clear")}
        </Button>
        <Button onPress={onDismiss}>{t("common.cancel")}</Button>
        <Button mode="contained" onPress={handleApply}>
          {t("common.apply")}
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

export function FilterSheet({ visible, ...rest }: FilterSheetProps) {
  return <Portal>{visible ? <FilterDialogContent {...rest} /> : null}</Portal>;
}

const styles = StyleSheet.create({
  content: { gap: 10 },
  row: { flexDirection: "row", gap: 8 },
  half: { flex: 1 },
});
