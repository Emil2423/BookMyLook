import { useCallback, useState } from "react";
import * as Location from "expo-location";
import { useTranslation } from "react-i18next";
import "@/i18n";

export interface Coords {
  lat: number;
  lng: number;
}

/** Requests foreground location strictly on demand (never on mount, NFR-08). */
export function useLocation() {
  const { t } = useTranslation();
  const [coords, setCoords] = useState<Coords | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestLocation = useCallback(async (): Promise<Coords | null> => {
    setLoading(true);
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError(t("common.locationPermissionDenied"));
        return null;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const resolved = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      };
      setCoords(resolved);
      return resolved;
    } catch {
      setError(t("common.locationPermissionDenied"));
      return null;
    } finally {
      setLoading(false);
    }
  }, [t]);

  const clearLocation = useCallback(() => {
    setCoords(null);
    setError(null);
  }, []);

  return { coords, loading, error, requestLocation, clearLocation };
}
