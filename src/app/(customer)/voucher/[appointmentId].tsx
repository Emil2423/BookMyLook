import React from "react";
import { useLocalSearchParams } from "expo-router";
import { VoucherScreen } from "@/features/booking/VoucherScreen";

export default function VoucherRoute() {
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  return <VoucherScreen appointmentId={Number(appointmentId)} />;
}
