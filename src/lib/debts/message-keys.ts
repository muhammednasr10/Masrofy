import { translatePrefixedFeedback } from "@/lib/i18n/feedback";

export function translateMaybeDebtMessage(
  message: string,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  return translatePrefixedFeedback(
    message,
    "debts.",
    t,
    (key, params): Record<string, string | number> | null => {
      if (
        key === "debts.errNoOpenForParty" ||
        key === "debts.notePayIOwe" ||
        key === "debts.notePayOwed"
      ) {
        const party = params[0] ?? "";
        return { party, name: party };
      }

      if (key === "debts.errRepayExceedsRemaining") {
        return { remaining: params[0] ?? "" };
      }

      return null;
    },
  );
}
