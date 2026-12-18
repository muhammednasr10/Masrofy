import type { PersonalAvailableCheck } from "@/lib/custody/personal-available-warning";
import type { CustodyFundingOption, CustodyFundingReadyLine } from "@/lib/custody/funding";
import { translateMaybeCustodyMessage } from "@/lib/custody/message-keys";
import { translatorForLocale } from "@/lib/i18n/locale-translator";
import { roundMoney } from "@/lib/utils/money";

export {
  readCustodyHardBlock,
  writeCustodyHardBlock,
} from "@/lib/custody/hard-block-prefs";

/** Greedy fill of deficit from open custody options on the wallet. */
export function suggestCustodyFundingForDeficit(
  deficit: number,
  options: CustodyFundingOption[],
): CustodyFundingReadyLine[] {
  let remaining = roundMoney(deficit);
  if (!(remaining > 0)) {
    return [];
  }

  const lines: CustodyFundingReadyLine[] = [];
  const sorted = [...options].sort((a, b) => b.remainingOnWallet - a.remainingOnWallet);

  for (const option of sorted) {
    if (!(remaining > 0)) {
      break;
    }
    const take = roundMoney(Math.min(option.remainingOnWallet, remaining));
    if (!(take > 0)) {
      continue;
    }
    lines.push({ custodyId: option.custodyId, amount: take });
    remaining = roundMoney(remaining - take);
  }

  return lines;
}

export type SpendGuardDecision =
  | { action: "allow" }
  | { action: "block"; message: string }
  | {
      action: "confirm";
      warning: string;
      confirm: string;
      suggestedFunding: CustodyFundingReadyLine[];
      suggestedLabel: string | null;
    };

export function decidePersonalAvailableSpend(input: {
  check: PersonalAvailableCheck;
  hardBlock: boolean;
  options: CustodyFundingOption[];
  formatAmount: (value: number) => string;
  locale?: "ar" | "en";
}): SpendGuardDecision {
  if (!input.check.exceeds) {
    return { action: "allow" };
  }

  const t = translatorForLocale(input.locale);
  const available = input.formatAmount(input.check.personalAvailable);
  const deficit = input.formatAmount(input.check.deficit);
  const suggestedFunding = suggestCustodyFundingForDeficit(input.check.deficit, input.options);
  const covered = suggestedFunding.reduce((sum, line) => sum + line.amount, 0);
  const defaultLabel = t("custody.defaultLabel");
  const suggestedLabel =
    suggestedFunding.length > 0 && covered + 0.001 >= input.check.deficit
      ? suggestedFunding
          .map((line) => {
            const option = input.options.find((row) => row.custodyId === line.custodyId);
            return `${option?.personName ?? defaultLabel} ${input.formatAmount(line.amount)}`;
          })
          .join(" + ")
      : null;

  if (input.hardBlock) {
    return {
      action: "block",
      message: translateMaybeCustodyMessage(`custody.guardHardBlock|${available}`, t),
    };
  }

  if (suggestedLabel) {
    return {
      action: "confirm",
      warning: translateMaybeCustodyMessage(
        `custody.guardDeficitWarning|${available}|${deficit}`,
        t,
      ),
      confirm: translateMaybeCustodyMessage(
        `custody.guardAutoFundConfirm|${suggestedLabel}`,
        t,
      ),
      suggestedFunding,
      suggestedLabel,
    };
  }

  return {
    action: "confirm",
    warning: translateMaybeCustodyMessage(`custody.guardSoftWarning|${available}`, t),
    confirm: t("custody.personalAvailableConfirm"),
    suggestedFunding: [],
    suggestedLabel: null,
  };
}

/** Browser prompt for spend guard. Returns whether to proceed and optional auto-funding. */
export function promptPersonalAvailableSpend(
  decision: SpendGuardDecision,
  locale: "ar" | "en" = "ar",
): {
  proceed: boolean;
  funding: CustodyFundingReadyLine[];
} {
  if (decision.action === "allow") {
    return { proceed: true, funding: [] };
  }

  if (decision.action === "block") {
    window.alert(decision.message);
    return { proceed: false, funding: [] };
  }

  if (decision.suggestedFunding.length > 0 && decision.suggestedLabel) {
    const useFunding = window.confirm(`${decision.warning}\n\n${decision.confirm}`);
    if (useFunding) {
      return { proceed: true, funding: decision.suggestedFunding };
    }

    const t = translatorForLocale(locale);
    const force = window.confirm(
      `${decision.warning}\n\n${t("custody.guardContinueWithoutFunding")}`,
    );
    return { proceed: force, funding: [] };
  }

  const ok = window.confirm(`${decision.warning}\n\n${decision.confirm}`);
  return { proceed: ok, funding: [] };
}
