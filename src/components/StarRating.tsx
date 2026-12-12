import React from "react";
import { StyleSheet, View } from "react-native";
import { IconButton, Text } from "react-native-paper";
import { toNumber } from "@/utils/booking";

interface StarRatingProps {
  rating: number | string;
  interactive?: boolean;
  onChange?: (next: number) => void;
  showValue?: boolean;
}

export function StarRating({
  rating,
  interactive = false,
  onChange,
  showValue = true,
}: StarRatingProps) {
  const numeric = toNumber(rating);

  if (interactive) {
    return (
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((star) => (
          <IconButton
            key={star}
            icon={star <= numeric ? "star" : "star-outline"}
            iconColor={star <= numeric ? "#C88A3B" : "#9E9E9E"}
            size={28}
            onPress={() => onChange?.(star)}
            testID={`star-rate-${star}`}
            accessibilityLabel={`Rate ${star} stars`}
          />
        ))}
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <Text variant="labelLarge" style={styles.star}>
        ★
      </Text>
      {showValue ? (
        <Text variant="labelMedium" style={styles.value}>
          {numeric.toFixed(1)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 3 },
  star: { color: "#C88A3B" },
  value: { fontWeight: "700" },
});
