import {
  exceedsPersonalAvailable,
  getWalletCustodyTotal,
  getWalletPersonalAvailable,
  type CustodyAllocation,
} from "@/lib/custody/balance";
import type { Transaction, Wallet } from "@/lib/types/database";
import { calculateWalletBalance } from "@/lib/wallets/balance";
import { roundMoney } from "@/lib/utils/money";

export type PersonalAvailableCheck = {
  exceeds: boolean;
  actual: number;
  custody: number;
  personalAvailable: number;
  amount: number;
  deficit: number;
};

export function checkPersonalAvailableSpend(input: {
  wallet: Wallet | null | undefined;
  transactions: Transaction[];
  allocations: CustodyAllocation[];
  amount: number;
}): PersonalAvailableCheck {
  const amount = roundMoney(input.amount);
  const actual = input.wallet
    ? calculateWalletBalance(input.wallet, input.transactions)
    : 0;
  const custody = input.wallet
    ? getWalletCustodyTotal(input.wallet.id, input.allocations)
    : 0;
  const personalAvailable = getWalletPersonalAvailable(actual, custody);

  return {
    exceeds: exceedsPersonalAvailable(amount, personalAvailable),
    actual,
    custody,
    personalAvailable,
    amount,
    deficit: roundMoney(Math.max(0, amount - personalAvailable)),
  };
}

/** Browser confirm helper — returns true when the user may proceed. */
export function confirmPersonalAvailableDeficit(
  check: PersonalAvailableCheck,
  messages: { warning: string; confirm: string },
) {
  if (!check.exceeds) {
    return true;
  }

  return window.confirm(`${messages.warning}\n\n${messages.confirm}`);
}
