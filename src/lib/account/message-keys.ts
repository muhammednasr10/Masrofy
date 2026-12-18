import { translatePrefixedFeedback } from "@/lib/i18n/feedback";

export function translateMaybeAccountMessage(
  message: string,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  return translatePrefixedFeedback(message, "account.", t);
}
