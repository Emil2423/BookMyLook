import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en.json";
import az from "./az.json";

export const resources = {
  en: { translation: en },
  az: { translation: az },
} as const;

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: "en",
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
  });
}

export default i18n;
