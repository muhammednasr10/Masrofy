import { translatePrefixedFeedback } from "@/lib/i18n/feedback";

export function isWalletMessageKey(message: string) {
  return message.startsWith("wallets.");
}

export function translateMaybeWalletMessage(
  message: string,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  return translatePrefixedFeedback(message, "wallets.", t, (key, params) => {
    const mapped: Record<string, string | number> = {};

    if (key === "wallets.errInventoryCategory") {
      mapped.name = params[0] ?? "";
      return mapped;
    }

    if (key === "wallets.errBalanceLockFailed") {
      mapped.desired = params[0] ?? "";
      mapped.verified = params[1] ?? "";
      return mapped;
    }

    if (key === "wallets.errCreditRepayExceedsOwed") {
      mapped.owed = params[0] ?? "";
      return mapped;
    }

    if (key === "wallets.errInventoryKnownMismatch") {
      mapped.verified = params[0] ?? "";
      mapped.desired = params[1] ?? "";
      return mapped;
    }

    if (key === "wallets.guardCashHardBlock") {
      mapped.balance = params[0] ?? "";
      mapped.amount = params[1] ?? "";
      mapped.deficit = params[2] ?? "";
      mapped.projected = params[3] ?? "";
      return mapped;
    }

    if (key === "wallets.guardCashWarning") {
      mapped.balance = params[0] ?? "";
      mapped.amount = params[1] ?? "";
      mapped.projected = params[2] ?? "";
      mapped.deficit = params[3] ?? "";
      return mapped;
    }

    return null;
  });
}
