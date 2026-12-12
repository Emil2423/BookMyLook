import type { ImageSourcePropType } from "react-native";
import { API_ORIGIN } from "@/api/client";

const LOCAL_IMAGES: Record<string, ImageSourcePropType> = {
  "local://nizami-barber": require("../../assets/images/salons/nizami-barber.png"),
  "local://ganjlik-beauty": require("../../assets/images/salons/ganjlik-beauty.png"),
  "local://port-baku-atelier": require("../../assets/images/salons/port-baku-atelier.png"),
  "local://yasamal-cuts": require("../../assets/images/salons/yasamal-cuts.png"),
  "local://heritage-spa": require("../../assets/images/salons/heritage-spa.png"),
  "local://login-editorial": require("../../assets/images/salons/login-editorial.png"),
};

export const FALLBACK_SALON_IMAGES: ImageSourcePropType[] = [
  LOCAL_IMAGES["local://nizami-barber"],
  LOCAL_IMAGES["local://ganjlik-beauty"],
  LOCAL_IMAGES["local://port-baku-atelier"],
  LOCAL_IMAGES["local://yasamal-cuts"],
  LOCAL_IMAGES["local://heritage-spa"],
];

export const LOGIN_EDITORIAL_IMAGE: ImageSourcePropType =
  LOCAL_IMAGES["local://login-editorial"];

export function getFallbackSalonImage(seed?: number | string): ImageSourcePropType {
  if (typeof seed === "number" && Number.isFinite(seed)) {
    const idx = Math.abs(Math.trunc(seed)) % FALLBACK_SALON_IMAGES.length;
    return FALLBACK_SALON_IMAGES[idx];
  }
  if (typeof seed === "string" && seed.trim().length > 0) {
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    return FALLBACK_SALON_IMAGES[hash % FALLBACK_SALON_IMAGES.length];
  }
  return FALLBACK_SALON_IMAGES[0];
}

export function resolveImageSource(
  uri: string | null | undefined,
): ImageSourcePropType | undefined {
  if (!uri) return undefined;
  const trimmed = uri.trim();
  if (!trimmed) return undefined;
  if (LOCAL_IMAGES[trimmed]) {
    return LOCAL_IMAGES[trimmed];
  }
  if (/^(https?:|file:|content:|data:)/i.test(trimmed)) {
    return { uri: trimmed };
  }
  const cleanOrigin = API_ORIGIN.replace(/\/+$/, "");
  const cleanPath = trimmed.replace(/^\/+/, "");
  return { uri: cleanOrigin ? `${cleanOrigin}/${cleanPath}` : `/${cleanPath}` };
}
