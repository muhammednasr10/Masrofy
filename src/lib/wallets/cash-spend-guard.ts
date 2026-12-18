import { translatorForLocale } from "@/lib/i18n/locale-translator";
import type { Transaction, Wallet } from "@/lib/types/database";
import {
  calculateWalletBalance,
  isCreditWallet,
} from "@/lib/wallets/balance";
import { readCashBalanceHardBlock } from "@/lib/wallets/cash-hard-block-prefs";
import { isInvestmentWallet } from "@/lib/wallets/investment-link";
import { translateMaybeWalletMessage } from "@/lib/wallets/message-keys";
import { roundMoney } from "@/lib/utils/money";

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

  const t = translatorForLocale(input.locale);
  const balance = input.formatAmount(input.check.balance);
  const amount = input.formatAmount(input.check.amount);
  const projected = input.formatAmount(input.check.projected);
  const deficit = input.formatAmount(input.check.deficit);

  if (input.hardBlock ?? readCashBalanceHardBlock()) {
    return {
      action: "block",
      message: translateMaybeWalletMessage(
        `wallets.guardCashHardBlock|${balance}|${amount}|${deficit}|${projected}`,
        t,
      ),
    };
  }

  return {
    action: "confirm",
    warning: translateMaybeWalletMessage(
      `wallets.guardCashWarning|${balance}|${amount}|${projected}|${deficit}`,
      t,
    ),
    confirm: t("wallets.guardCashConfirm"),
  };
}
