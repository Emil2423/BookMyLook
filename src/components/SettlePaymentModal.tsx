import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Chip, Dialog, Portal, Text } from "react-native-paper";
import { useTranslation } from "react-i18next";
import type { PaymentMethod } from "@/types/enums";
import { formatPrice } from "@/utils/format";

interface SettlePaymentModalProps {
  visible: boolean;
  amount: number | string;
  loading?: boolean;
  onDismiss: () => void;
  onConfirm: (method: PaymentMethod) => void;
}

export function SettlePaymentModal({
  visible,
  amount,
  loading = false,
  onDismiss,
  onConfirm,
}: SettlePaymentModalProps) {
  const { t } = useTranslation();
  const [method, setMethod] = useState<PaymentMethod>("CASH");

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Title>{t("staff.settlePayment")}</Dialog.Title>
        <Dialog.Content style={styles.content}>
          <Text variant="titleMedium" style={styles.amount}>
            {formatPrice(amount)}
          </Text>
          <Text variant="labelLarge">{t("staff.paymentMethodLabel")}</Text>
          <View style={styles.row}>
            <Chip
              selected={method === "CASH"}
              onPress={() => setMethod("CASH")}
              testID="payment-method-CASH"
            >
              {t("enums.paymentMethod.CASH")}
            </Chip>
            <Chip
              selected={method === "CARD_AT_POS"}
              onPress={() => setMethod("CARD_AT_POS")}
              testID="payment-method-CARD_AT_POS"
            >
              {t("enums.paymentMethod.CARD_AT_POS")}
            </Chip>
          </View>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>{t("common.cancel")}</Button>
          <Button
            mode="contained"
            loading={loading}
            onPress={() => onConfirm(method)}
            testID="confirm-settle-payment"
          >
            {t("staff.markPaid")}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12 },
  amount: { fontWeight: "700" },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
});
