import { describe, expect, it } from "vitest";
import {
  appendTransactionToSnapshot,
  removeTransactionFromSnapshot,
  type ExpensesPageSnapshot,
} from "@/lib/expenses/append-transaction";
import type { OfflineTransaction } from "@/lib/offline/types";
import { makeWallet } from "@/test/factories";

function makeOfflineTx(overrides: Partial<OfflineTransaction> = {}): OfflineTransaction {
  return {
    id: "tx-1",
    user_id: "u1",
    wallet_id: "w1",
    category_id: "c1",
    amount: 40,
    type: "expense",
    note: null,
    transaction_date: "2026-03-10",
    transfer_role: null,
    created_at: "2026-03-10T00:00:00.000Z",
    client_transaction_id: "client-1",
    sync_status: "pending",
    categories: null,
    wallets: null,
    ...overrides,
  } as OfflineTransaction;
}

function emptySnapshot(overrides: Partial<ExpensesPageSnapshot> = {}): ExpensesPageSnapshot {
  return {
    currency: "EGP",
    categories: [],
    wallets: [makeWallet({ id: "w1" })],
    transactions: [],
    monthTransactions: [],
    balanceTransactions: [],
    ...overrides,
  };
}

describe("appendTransactionToSnapshot / removeTransactionFromSnapshot", () => {
  it("appends into month and balance lists when the date is in range", () => {
    const tx = makeOfflineTx();
    const next = appendTransactionToSnapshot(emptySnapshot(), tx, "2026-03-01", "2026-03-31");

    expect(next.transactions).toHaveLength(1);
    expect(next.monthTransactions).toHaveLength(1);
    expect(next.balanceTransactions[0]?.id).toBe("tx-1");
  });

  it("removes a transaction from all snapshot lists", () => {
    const tx = makeOfflineTx();
    const withTx = appendTransactionToSnapshot(emptySnapshot(), tx, "2026-03-01", "2026-03-31");
    const next = removeTransactionFromSnapshot(withTx, "tx-1");

    expect(next.transactions).toHaveLength(0);
    expect(next.monthTransactions).toHaveLength(0);
    expect(next.balanceTransactions).toHaveLength(0);
  });
});
