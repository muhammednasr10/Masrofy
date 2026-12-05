import type { Transaction, Wallet } from "@/lib/types/database";
import { calculateWalletBalance } from "@/lib/wallets/balance";
import { roundMoney } from "@/lib/utils/money";

const TOLERANCE = 0.02;

/**
 * Throws if any wallet's live balance disagrees with `calculateWalletBalance`
 * by more than 2 piastres.
 */
export function assertDemoBalancesConsistent(
  wallets: Wallet[],
  transactions: Transaction[],
): void {
  const mismatches: string[] = [];

  for (const wallet of wallets) {
    const computed = calculateWalletBalance(wallet, transactions);
    const opening = Number(wallet.opening_balance);
    let net = 0;

    for (const transaction of transactions) {
      if (transaction.wallet_id !== wallet.id) {
        continue;
      }

      const amount = Number(transaction.amount);

      if (transaction.type === "transfer" || transaction.type === "custody") {
        net += transaction.transfer_role === "in" ? amount : -amount;
        continue;
      }

      net += transaction.type === "income" ? amount : -amount;
    }

    const expected = roundMoney(opening + net);
    const diff = Math.abs(roundMoney(computed - expected));

    if (diff > TOLERANCE) {
      mismatches.push(
        `${wallet.name}: calculated=${computed} expected=${expected} diff=${diff}`,
      );
    }
  }

  if (mismatches.length > 0) {
    throw new Error(
      `Demo wallet balances inconsistent (>${TOLERANCE}):\n${mismatches.join("\n")}`,
    );
  }
}
