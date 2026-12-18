import { describe, expect, it } from "vitest";
import {
  isPendingItemForTransaction,
  syncItemTransactionId,
} from "@/lib/offline/sync-queue-helpers";
import type { SyncQueueItem } from "@/lib/offline/types";

function baseItem(
  overrides: Partial<SyncQueueItem> & Pick<SyncQueueItem, "type" | "payload">,
): SyncQueueItem {
  return {
    id: "q1",
    userId: "u1",
    clientTransactionId: "tx-client",
    status: "pending",
    errorMessage: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  } as SyncQueueItem;
}

describe("sync-queue-helpers", () => {
  it("reads clientTransactionId for inserts and transfers", () => {
    const insert = baseItem({
      type: "insert_transaction",
      clientTransactionId: "local-1",
      payload: {
        wallet_id: "w1",
        category_id: "c1",
        amount: 10,
        type: "expense",
        note: null,
        transaction_date: "2026-01-02",
      },
    });
    expect(syncItemTransactionId(insert)).toBe("local-1");

    const transfer = baseItem({
      type: "wallet_transfer",
      clientTransactionId: "xfer-1",
      payload: {
        fromWalletId: "a",
        toWalletId: "b",
        amount: 5,
        note: null,
        transactionDate: "2026-01-02",
      },
    });
    expect(syncItemTransactionId(transfer)).toBe("xfer-1");
  });

  it("reads payload.transactionId for updates and deletes", () => {
    const update = baseItem({
      type: "update_transaction",
      payload: {
        transactionId: "server-9",
        wallet_id: "w1",
        category_id: null,
        amount: 12,
        type: "income",
        note: null,
        transaction_date: "2026-01-03",
      },
    });
    expect(syncItemTransactionId(update)).toBe("server-9");

    const del = baseItem({
      type: "delete_transaction",
      payload: { transactionId: "server-9" },
    });
    expect(syncItemTransactionId(del)).toBe("server-9");
  });

  it("only matches pending items for a transaction id", () => {
    const pending = baseItem({
      type: "delete_transaction",
      status: "pending",
      payload: { transactionId: "tx-1" },
    });
    const failed = baseItem({
      type: "delete_transaction",
      status: "failed",
      payload: { transactionId: "tx-1" },
    });

    expect(isPendingItemForTransaction(pending, "tx-1")).toBe(true);
    expect(isPendingItemForTransaction(failed, "tx-1")).toBe(false);
    expect(isPendingItemForTransaction(pending, "other")).toBe(false);
  });
});
