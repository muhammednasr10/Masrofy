import type { PersonalAvailableCheck } from "@/lib/custody/personal-available-warning";
import type { CustodyFundingOption, CustodyFundingReadyLine } from "@/lib/custody/funding";
import {
  decidePersonalAvailableSpend,
  promptPersonalAvailableSpend,
} from "@/lib/custody/spend-guard";
import { readCustodyHardBlock } from "@/lib/custody/hard-block-prefs";

/** One-shot browser guard used by expense save and wallet transfer. */
export function runPersonalAvailableSpendGuard(input: {
  check: PersonalAvailableCheck;
  options?: CustodyFundingOption[];
  formatAmount: (value: number) => string;
  locale?: "ar" | "en";
  hardBlock?: boolean;
}): { proceed: boolean; funding: CustodyFundingReadyLine[] } {
  if (!input.check.exceeds) {
    return { proceed: true, funding: [] };
  }

  const decision = decidePersonalAvailableSpend({
    check: input.check,
    hardBlock: input.hardBlock ?? readCustodyHardBlock(),
    options: input.options ?? [],
    formatAmount: input.formatAmount,
    locale: input.locale ?? "ar",
  });

  return promptPersonalAvailableSpend(decision, input.locale ?? "ar");
}
