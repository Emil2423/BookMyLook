import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import i18n from "@/i18n";

export type ThemeMode = "light" | "dark";
export type AppLocale = "en" | "az";

const THEME_STORAGE_KEY = "bookmylook_theme_mode";
const LOCALE_STORAGE_KEY = "bookmylook_locale";

interface PreferencesState {
  themeMode: ThemeMode;
  locale: AppLocale;
  hydrated: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setLocale: (locale: AppLocale) => Promise<void>;
  hydrate: () => Promise<void>;
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  themeMode: "light",
  locale: "en",
  hydrated: false,

  setThemeMode: async (themeMode) => {
    set({ themeMode });
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // Ignore storage persistence errors in constrained environments
    }
  },

  setLocale: async (locale) => {
    set({ locale });
    await i18n.changeLanguage(locale);
    try {
      await AsyncStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage persistence errors
    }
  },

  hydrate: async () => {
    try {
      const [savedTheme, savedLocale] = await Promise.all([
        AsyncStorage.getItem(THEME_STORAGE_KEY),
        AsyncStorage.getItem(LOCALE_STORAGE_KEY),
      ]);
      const themeMode: ThemeMode = savedTheme === "dark" ? "dark" : "light";
      const locale: AppLocale = savedLocale === "az" ? "az" : "en";
      await i18n.changeLanguage(locale);
      set({ themeMode, locale, hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },
}));
