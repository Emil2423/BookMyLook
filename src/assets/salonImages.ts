import type { ImageSourcePropType } from "react-native";

const LOCAL_IMAGES: Record<string, ImageSourcePropType> = {
  "local://nizami-barber": require("../../assets/images/salons/nizami-barber.png"),
  "local://ganjlik-beauty": require("../../assets/images/salons/ganjlik-beauty.png"),
  "local://port-baku-atelier": require("../../assets/images/salons/port-baku-atelier.png"),
  "local://yasamal-cuts": require("../../assets/images/salons/yasamal-cuts.png"),
  "local://heritage-spa": require("../../assets/images/salons/heritage-spa.png"),
  "local://login-editorial": require("../../assets/images/salons/login-editorial.png"),
};

export const LOGIN_EDITORIAL_IMAGE: ImageSourcePropType =
  LOCAL_IMAGES["local://login-editorial"];

export function resolveImageSource(
  uri: string | null | undefined,
): ImageSourcePropType | undefined {
  if (!uri) return undefined;
  const trimmed = uri.trim();
  if (!trimmed) return undefined;
  if (LOCAL_IMAGES[trimmed]) {
    return LOCAL_IMAGES[trimmed];
  }
  return { uri: trimmed };
}
