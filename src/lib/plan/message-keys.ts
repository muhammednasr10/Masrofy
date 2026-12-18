import { translatePrefixedFeedback } from "@/lib/i18n/feedback";

export function translateMaybePlanMessage(
  message: string,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  return translatePrefixedFeedback(message, "plan.", t, (key, params) => {
    if (key === "plan.errHorizonLineDates" || key === "plan.msgCategoryAdded") {
      return { name: params[0] ?? "" };
    }
    return null;
  });
}
