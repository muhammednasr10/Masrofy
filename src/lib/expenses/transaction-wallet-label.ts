import { getTransactionWalletDisplay } from "@/lib/expenses/display";
import type { OfflineTransaction } from "@/lib/offline/types";
import type { Wallet } from "@/lib/types/database";

export function getWalletLabel(
  wallets: Wallet[],
  transaction: OfflineTransaction & {
    transferPair?: {
      fromWalletLabel: string;
      toWalletLabel: string;
    };
  },
  noWalletLabel: string,
  transferArrowLabel: string,
) {
  if (transaction.transferPair) {
    return `${transaction.transferPair.fromWalletLabel} ${transferArrowLabel} ${transaction.transferPair.toWalletLabel}`;
  }

  const walletDisplay = getTransactionWalletDisplay(wallets, transaction.wallet_id);

  if (!walletDisplay) {
    return `${transaction.wallets?.icon ?? ""} ${transaction.wallets?.name ?? noWalletLabel}`.trim();
  }

  return `${walletDisplay.wallet.icon} ${walletDisplay.wallet.name}`;
}