import { translatePrefixedFeedback } from "@/lib/i18n/feedback";

export function isCustodyMessageKey(message: string) {
  return message.startsWith("custody.");
}

export function translateMaybeCustodyMessage(
  message: string,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  return translatePrefixedFeedback(message, "custody.", t, (key, params) => {
    const mapped: Record<string, string | number> = {};

    if (
      key === "custody.guardHardBlock" ||
      key === "custody.guardSoftWarning" ||
      key === "custody.personalAvailableWarning"
    ) {
      mapped.available = params[0] ?? "";
      return mapped;
    }

    if (key === "custody.guardDeficitWarning") {
      mapped.available = params[0] ?? "";
      mapped.deficit = params[1] ?? "";
      return mapped;
    }

    if (key === "custody.guardAutoFundConfirm") {
      mapped.label = params[0] ?? "";
      return mapped;
    }

    if (key === "custody.errFundingExceedsPersonRemaining") {
      mapped.name = params[0] ?? "";
      mapped.remaining = params[1] ?? "";
      return mapped;
    }

    if (
      key === "custody.noteIncoming" ||
      key === "custody.noteReturn" ||
      key === "custody.noteTransfer" ||
      key === "custody.errNoOpenForParty"
    ) {
      mapped.name = params.join("|");
      return mapped;
    }

    return null;
  });
}
