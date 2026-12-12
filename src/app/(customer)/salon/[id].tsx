import React from "react";
import { useLocalSearchParams } from "expo-router";
import { SalonProfileScreen } from "@/features/salons/SalonProfileScreen";

export default function SalonDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SalonProfileScreen salonId={Number(id)} />;
}
