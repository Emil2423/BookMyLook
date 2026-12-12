import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { ProfileScreen } from "@/features/auth/ProfileScreen";
import { authApi } from "@/api/auth";
import { resetMockDb } from "@/api/mock/db";
import { useAuthStore } from "@/store/authStore";
import { usePreferencesStore } from "@/store/preferencesStore";
import { renderWithProviders } from "../../test-utils";

describe("ProfileScreen", () => {
  beforeEach(async () => {
    resetMockDb();
    await usePreferencesStore.getState().setThemeMode("light");
    await usePreferencesStore.getState().setLocale("en");
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);
    jest.clearAllMocks();
  });

  it("switches Light/Dark theme, toggles EN/AZ language, and logs out", async () => {
    const { getByTestId, findByText } = await renderWithProviders(<ProfileScreen />);

    expect(await findByText("Profile & Settings")).toBeTruthy();

    await fireEvent.press(getByTestId("theme-dark-chip"));
    expect(usePreferencesStore.getState().themeMode).toBe("dark");

    await fireEvent.press(getByTestId("locale-az-chip"));
    expect(usePreferencesStore.getState().locale).toBe("az");
    expect(await findByText("Profil və Tənzimləmələr")).toBeTruthy();

    await fireEvent.press(getByTestId("profile-logout-btn"));
    await waitFor(() => {
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });
  });
});
