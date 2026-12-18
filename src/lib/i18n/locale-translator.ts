import arMessages from "@/i18n/messages/ar.json";
import enMessages from "@/i18n/messages/en.json";
import { createTranslator, type Translator } from "@/i18n/translate";

const arTranslator = createTranslator(arMessages);
const enTranslator = createTranslator(enMessages);

/** Sync translator for lib helpers that cannot take a React `t` (alerts, guards). */
export function translatorForLocale(locale: "ar" | "en" | undefined): Translator {
  return locale === "en" ? enTranslator : arTranslator;
}
