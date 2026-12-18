import { translatePrefixedFeedback } from "@/lib/i18n/feedback";

export function translateMaybeDebtMessage(
  message: string,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  return translatePrefixedFeedback(message, "debts.", t, (key, params) => {
    if (
      key === "debts.errNoOpenForParty" ||
      key === "debts.notePayIOwe" ||
      key === "debts.notePayOwed"
    ) {
      return { party: params[0] ?? "", name: params[0] ?? "" };
    }
    return null;
  });
}
