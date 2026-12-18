import {
  getWalletCustodyTotal,
  getWalletPersonalAvailable,
  type CustodyAllocation,
} from "@/lib/custody/balance";
import type { Transaction, Wallet } from "@/lib/types/database";
import { calculateWalletBalance } from "@/lib/wallets/balance";
import { getOperationalWallets } from "@/lib/wallets/investment-link";
import { normalizeWallets } from "@/lib/wallets/normalize";
import { roundMoney } from "@/lib/utils/money";

export type WalletCustodyDeficit = {
  walletId: string;
  walletName: string;
  walletIcon: string;
  actual: number;
  custody: number;
  personalAvailable: number;
  deficit: number;
};

/** Wallets where recorded cash is below custody claims (personal available negative). */
export function listWalletCustodyDeficits(input: {
  wallets: Wallet[];
  transactions: Transaction[];
  allocations: CustodyAllocation[];
}): WalletCustodyDeficit[] {
  const deficits: WalletCustodyDeficit[] = [];

  for (const wallet of getOperationalWallets(normalizeWallets(input.wallets))) {
    const actual = calculateWalletBalance(wallet, input.transactions);
    const custody = getWalletCustodyTotal(wallet.id, input.allocations);
    const personalAvailable = getWalletPersonalAvailable(actual, custody);

    if (!(personalAvailable < 0)) {
      continue;
    }

    deficits.push({
      walletId: wallet.id,
      walletName: wallet.name,
      walletIcon: wallet.icon,
      actual,
      custody,
      personalAvailable,
      deficit: roundMoney(-personalAvailable),
    });
  }

  return deficits.sort((left, right) => right.deficit - left.deficit);
}

export function sumCustodyDeficit(deficits: WalletCustodyDeficit[]) {
  return roundMoney(deficits.reduce((sum, row) => sum + row.deficit, 0));
}

/** Inventory: actual cash entered is below custody claims on that wallet. */
export function inventoryBelowCustodyClaim(input: {
  actualBalance: number;
  custodyOnWallet: number;
}) {
  const actual = roundMoney(input.actualBalance);
  const custody = roundMoney(input.custodyOnWallet);
  if (!(custody > 0)) {
    return null;
  }
  if (actual + 0.001 >= custody) {
    return null;
  }
  return {
    custody,
    actual,
    shortfall: roundMoney(custody - actual),
  };
}
