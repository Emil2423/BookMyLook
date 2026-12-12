import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { useTranslation } from "react-i18next";
import { genderBadgeColors } from "@/theme/tokens";
import type { GenderApplicability, GenderType } from "@/types/enums";

interface GenderBadgeProps {
  value: GenderType | GenderApplicability;
}

export function GenderBadge({ value }: GenderBadgeProps) {
  const { t } = useTranslation();
  const tone = genderBadgeColors[value];

  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: tone.background, borderColor: tone.border },
      ]}
      accessibilityLabel={t(`enums.gender.${value}`)}
    >
      <Text variant="labelSmall" style={[styles.label, { color: tone.text }]}>
        {t(`enums.gender.${value}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  label: {
    fontWeight: "700",
  },
});
