import { translatePrefixedFeedback } from "@/lib/i18n/feedback";

export function translateMaybeRecurringMessage(
  message: string,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  return translatePrefixedFeedback(message, "recurring.", t, (key, params) => {
    if (key === "recurring.msgRegistered" || key === "recurring.msgSkipped") {
      return { title: params[0] ?? "" };
    }
    return null;
  });
}
