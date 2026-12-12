import { usePreferencesStore } from "@/store/preferencesStore";
import { darkTheme, lightTheme } from "@/theme/paperTheme";

/** Returns the active MD3 theme object and theme-switching helpers. */
export function useAppTheme() {
  const themeMode = usePreferencesStore((s) => s.themeMode);
  const setThemeMode = usePreferencesStore((s) => s.setThemeMode);

  return {
    themeMode,
    isDark: themeMode === "dark",
    theme: themeMode === "dark" ? darkTheme : lightTheme,
    toggleTheme: () => setThemeMode(themeMode === "dark" ? "light" : "dark"),
    setThemeMode,
  };
}
