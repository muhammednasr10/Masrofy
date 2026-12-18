import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";
import type { PersonalAvailableCheck } from "@/lib/custody/personal-available-warning";
import type { CustodyFundingOption, CustodyFundingReadyLine } from "@/lib/custody/funding";
import { roundMoney } from "@/lib/utils/money";

const HARD_BLOCK_KEY = "masrofy_custody_hard_block_v1";

export function readCustodyHardBlock() {
  if (!canUseLocalStorage()) {
    return false;
  }
  return readLocalStorageItem(HARD_BLOCK_KEY) === "1";
}

export function writeCustodyHardBlock(enabled: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }
  writeLocalStorageItem(HARD_BLOCK_KEY, enabled ? "1" : "0");
}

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

  const isArabic = input.locale !== "en";
  const available = input.formatAmount(input.check.personalAvailable);
  const deficit = input.formatAmount(input.check.deficit);
  const suggestedFunding = suggestCustodyFundingForDeficit(input.check.deficit, input.options);
  const covered = suggestedFunding.reduce((sum, line) => sum + line.amount, 0);
  const suggestedLabel =
    suggestedFunding.length > 0 && covered + 0.001 >= input.check.deficit
      ? suggestedFunding
          .map((line) => {
            const option = input.options.find((row) => row.custodyId === line.custodyId);
            return `${option?.personName ?? "أمانة"} ${input.formatAmount(line.amount)}`;
          })
          .join(isArabic ? " + " : " + ")
      : null;

  if (input.hardBlock) {
    return {
      action: "block",
      message: isArabic
        ? `المبلغ أكبر من المتاح الشخصي (${available}). المنع الصارم للأمانات مفعّل — موّل من أمانة أو قلّل المبلغ.`
        : `Amount exceeds personal available (${available}). Hard custody block is on — fund from custody or lower the amount.`,
    };
  }

  if (suggestedLabel) {
    return {
      action: "confirm",
      warning: isArabic
        ? `المبلغ أكبر من المتاح الشخصي (${available}) بعجز ${deficit}.`
        : `Amount exceeds personal available (${available}) by ${deficit}.`,
      confirm: isArabic
        ? `تمويل من الأمانة تلقائيًا؟ (${suggestedLabel})\nإلغاء = متعدّلش. موافق = اربط التمويل. «إلغاء» ثم الحفظ من غير تمويل يسيّب عجز.`
        : `Auto-fund from custody? (${suggestedLabel})\nCancel = abort. OK = attach funding.`,
      suggestedFunding,
      suggestedLabel,
    };
  }

  return {
    action: "confirm",
    warning: isArabic
      ? `المبلغ أكبر من المتاح الشخصي (${available}). حقوق الأمانة مش هتتخصم تلقائي — المتابعة تعني عجز شخصي.`
      : `Amount exceeds personal available (${available}). Custody claims won't drop automatically — continuing creates a personal deficit.`,
    confirm: isArabic ? "متابعة على أي حال؟" : "Continue anyway?",
    suggestedFunding: [],
    suggestedLabel: null,
  };
}

/** Browser prompt for spend guard. Returns whether to proceed and optional auto-funding. */
export function promptPersonalAvailableSpend(decision: SpendGuardDecision): {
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

    const force = window.confirm(
      decision.warning.includes("عجز")
        ? `${decision.warning}\n\nمتابعة من غير تمويل أمانة؟ (هيتسجل عجز شخصي)`
        : `${decision.warning}\n\nContinue without custody funding? (creates a personal deficit)`,
    );
    return { proceed: force, funding: [] };
  }

  const ok = window.confirm(`${decision.warning}\n\n${decision.confirm}`);
  return { proceed: ok, funding: [] };
}
