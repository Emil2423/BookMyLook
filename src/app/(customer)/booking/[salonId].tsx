import React from "react";
import { useLocalSearchParams } from "expo-router";
import { BookingWizardScreen } from "@/features/booking/BookingWizardScreen";

export default function BookingRoute() {
  const { salonId } = useLocalSearchParams<{ salonId: string }>();
  return <BookingWizardScreen salonId={Number(salonId)} />;
}
