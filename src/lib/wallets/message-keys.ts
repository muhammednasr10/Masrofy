import { translatePrefixedFeedback } from "@/lib/i18n/feedback";

export function isWalletMessageKey(message: string) {
  return message.startsWith("wallets.");
}

export function translateMaybeWalletMessage(
  message: string,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  return translatePrefixedFeedback(message, "wallets.", t, (key, params) => {
    if (key === "wallets.errInventoryCategory") {
      return { name: params[0] ?? "" };
    }
    return null;
  });
}
