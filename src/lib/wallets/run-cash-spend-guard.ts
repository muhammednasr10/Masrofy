import {
  decideCashBalanceSpend,
  type CashBalanceCheck,
  type CashBalanceDecision,
} from "@/lib/wallets/cash-spend-guard";

/** Browser prompt: OK continues (allows negative), Cancel aborts. */
export function promptCashBalanceSpend(decision: CashBalanceDecision): boolean {
  if (decision.action === "allow") {
    return true;
  }
  if (decision.action === "block") {
    window.alert(decision.message);
    return false;
  }
  return window.confirm(`${decision.warning}\n\n${decision.confirm}`);
}

export function runCashBalanceSpendGuard(input: {
  check: CashBalanceCheck;
  formatAmount: (value: number) => string;
  locale?: "ar" | "en";
  hardBlock?: boolean;
}): boolean {
  return promptCashBalanceSpend(
    decideCashBalanceSpend({
      check: input.check,
      hardBlock: input.hardBlock,
      formatAmount: input.formatAmount,
      locale: input.locale,
    }),
  );
}
