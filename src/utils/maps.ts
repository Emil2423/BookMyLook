import { Linking, Platform } from "react-native";

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Calculates great-circle distance in kilometers between two GPS points. */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/** Builds platform-friendly Apple Maps / Google Maps deep-link URL. */
export function buildMapsUrl(lat: number, lng: number, label: string): string {
  const encodedLabel = encodeURIComponent(label);
  if (Platform.OS === "ios") {
    return `http://maps.apple.com/?ll=${lat},${lng}&q=${encodedLabel}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

/** Opens the native maps application for turn-by-turn directions to a salon. */
export async function openExternalMaps(lat: number, lng: number, label: string): Promise<void> {
  const url = buildMapsUrl(lat, lng, label);
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
  }
}
