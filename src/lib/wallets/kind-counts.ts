import { isCreditWallet } from "@/lib/wallets/balance";
import { getOperationalWallets } from "@/lib/wallets/investment-link";
import { getWalletParentId } from "@/lib/wallets/normalize";
import type { Wallet } from "@/lib/types/database";

export type WalletKindCounts = {
  total: number;
  cash: number;
  bank: number;
  wallet: number;
  debit: number;
  credit: number;
};

/** Counts top-level wallets only — sub-wallets under a bank stay under the bank. */
export function countWalletKinds(wallets: Wallet[]): WalletKindCounts {
  const topLevelWallets = getOperationalWallets(wallets).filter(
    (wallet) => getWalletParentId(wallet) === null,
  );
  const counts: WalletKindCounts = {
    total: topLevelWallets.length,
    cash: 0,
    bank: 0,
    wallet: 0,
    debit: 0,
    credit: 0,
  };

  for (const wallet of topLevelWallets) {
    if (isCreditWallet(wallet)) {
      counts.credit += 1;
      continue;
    }

    if (wallet.wallet_type === "card") {
      counts.debit += 1;
      continue;
    }

    if (wallet.wallet_type === "cash") {
      counts.cash += 1;
      continue;
    }

    if (wallet.wallet_type === "bank") {
      counts.bank += 1;
      continue;
    }

    counts.wallet += 1;
  }

  return counts;
}
