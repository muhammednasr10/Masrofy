import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";
import type { Transaction, Wallet } from "@/lib/types/database";
import {
  calculateWalletBalance,
  isCreditWallet,
} from "@/lib/wallets/balance";
import { isInvestmentWallet } from "@/lib/wallets/investment-link";
import { roundMoney } from "@/lib/utils/money";

const HARD_BLOCK_KEY = "masrofy_cash_balance_hard_block_v1";

export function readCashBalanceHardBlock() {
  if (!canUseLocalStorage()) {
    return false;
  }
  return readLocalStorageItem(HARD_BLOCK_KEY) === "1";
}

export function writeCashBalanceHardBlock(enabled: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }
  writeLocalStorageItem(HARD_BLOCK_KEY, enabled ? "1" : "0");
}

export type CashBalanceCheck = {
  applies: boolean;
  exceeds: boolean;
  balance: number;
  amount: number;
  projected: number;
  deficit: number;
};

/** True when a cash/bank spend would push the recorded wallet balance below zero. */
export function checkCashBalanceSpend(input: {
  wallet: Wallet | null | undefined;
  transactions: Transaction[];
  amount: number;
}): CashBalanceCheck {
  const amount = roundMoney(input.amount);
  const empty: CashBalanceCheck = {
    applies: false,
    exceeds: false,
    balance: 0,
    amount,
    projected: 0,
    deficit: 0,
  };

  if (!input.wallet || !(amount > 0)) {
    return empty;
  }

  if (isCreditWallet(input.wallet) || isInvestmentWallet(input.wallet)) {
    return empty;
  }

  const balance = calculateWalletBalance(input.wallet, input.transactions);
  const projected = roundMoney(balance - amount);
  const deficit = roundMoney(Math.max(0, -projected));

  return {
    applies: true,
    exceeds: projected < -0.001,
    balance,
    amount,
    projected,
    deficit,
  };
}

export type CashBalanceDecision =
  | { action: "allow" }
  | { action: "block"; message: string }
  | { action: "confirm"; warning: string; confirm: string };

export function decideCashBalanceSpend(input: {
  check: CashBalanceCheck;
  hardBlock?: boolean;
  formatAmount: (value: number) => string;
  locale?: "ar" | "en";
}): CashBalanceDecision {
  if (!input.check.applies || !input.check.exceeds) {
    return { action: "allow" };
  }

  const isArabic = input.locale !== "en";
  const balance = input.formatAmount(input.check.balance);
  const amount = input.formatAmount(input.check.amount);
  const projected = input.formatAmount(input.check.projected);
  const deficit = input.formatAmount(input.check.deficit);

  if (input.hardBlock ?? readCashBalanceHardBlock()) {
    return {
      action: "block",
      message: isArabic
        ? `الرصيد الحالي ${balance}. المبلغ ${amount} هيخلي المحفظة سالبة بـ ${deficit}. المنع الصارم للرصيد النقدي مفعّل — قلّل المبلغ أو حوّل فلوس الأول.`
        : `Balance is ${balance}. Spending ${amount} would leave ${projected} (${deficit} over). Cash hard-block is on — lower the amount or transfer in first.`,
    };
  }

  return {
    action: "confirm",
    warning: isArabic
      ? `الرصيد الحالي ${balance}.\nالمبلغ ${amount} هيخلي الرصيد ${projected} (سالب بـ ${deficit}).`
      : `Current balance ${balance}.\nSpending ${amount} would leave ${projected} (${deficit} overdrawn).`,
    confirm: isArabic
      ? "اختياراتك:\n• موافق = كمّل واسمح بالرصيد السالب\n• إلغاء = متعملش العملية"
      : "Your choices:\n• OK = continue and allow a negative balance\n• Cancel = abort this action",
  };
}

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
