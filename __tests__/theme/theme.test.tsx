import AsyncStorage from "@react-native-async-storage/async-storage";
import { darkTheme, lightTheme } from "@/theme/paperTheme";
import { genderBadgeColors } from "@/theme/tokens";
import { usePreferencesStore } from "@/store/preferencesStore";

describe("MD3 theme and preferences store", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await usePreferencesStore.getState().setThemeMode("light");
    await usePreferencesStore.getState().setLocale("en");
  });

  it("toggles between MD3LightTheme and MD3DarkTheme", async () => {
    expect(lightTheme.dark).toBe(false);
    expect(darkTheme.dark).toBe(true);

    await usePreferencesStore.getState().setThemeMode("dark");
    expect(usePreferencesStore.getState().themeMode).toBe("dark");

    await usePreferencesStore.getState().setThemeMode("light");
    expect(usePreferencesStore.getState().themeMode).toBe("light");
  });

  it("provides distinct visual badge colors for MEN, WOMEN, and UNISEX/ALL", () => {
    expect(genderBadgeColors.MEN.background).not.toBe(genderBadgeColors.WOMEN.background);
    expect(genderBadgeColors.WOMEN.background).not.toBe(genderBadgeColors.UNISEX.background);
    expect(genderBadgeColors.UNISEX.background).toBe(genderBadgeColors.ALL.background);
  });

  it("switches locale preference between en and az and hydrates from AsyncStorage", async () => {
    await usePreferencesStore.getState().setThemeMode("dark");
    await usePreferencesStore.getState().setLocale("az");
    expect(usePreferencesStore.getState().locale).toBe("az");

    usePreferencesStore.setState({ themeMode: "light", locale: "en", hydrated: false });
    await usePreferencesStore.getState().hydrate();
    expect(usePreferencesStore.getState().hydrated).toBe(true);
    expect(usePreferencesStore.getState().themeMode).toBe("dark");
    expect(usePreferencesStore.getState().locale).toBe("az");
  });
});
