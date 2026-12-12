import * as Location from "expo-location";
import { act, renderHook } from "@testing-library/react-native";
import { useLocation } from "@/hooks/useLocation";

describe("useLocation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("does NOT request location permission on mount (NFR-08)", async () => {
    await renderHook(() => useLocation());
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it("returns coordinates when user triggers requestLocation and grants permission", async () => {
    const { result } = await renderHook(() => useLocation());

    let coords: { lat: number; lng: number } | null = null;
    await act(async () => {
      coords = await result.current.requestLocation();
    });

    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(coords).toEqual({ lat: 40.3777, lng: 49.8519 });
    expect(result.current.coords).toEqual({ lat: 40.3777, lng: 49.8519 });
    expect(result.current.error).toBeNull();
  });

  it("sets localized error gracefully without crashing when permission is denied", async () => {
    jest
      .spyOn(Location, "requestForegroundPermissionsAsync")
      .mockResolvedValueOnce({ status: "denied" } as Location.LocationPermissionResponse);

    const { result } = await renderHook(() => useLocation());

    await act(async () => {
      const coords = await result.current.requestLocation();
      expect(coords).toBeNull();
    });

    expect(result.current.error).toBeTruthy();
  });
});
