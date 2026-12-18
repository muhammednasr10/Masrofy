import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAuthenticatedUser = vi.hoisted(() => vi.fn());
const listPendingSyncItems = vi.hoisted(() => vi.fn());
const markSyncItemFailed = vi.hoisted(() => vi.fn());
const removeSyncItem = vi.hoisted(() => vi.fn());
const retryFailedSyncItems = vi.hoisted(() => vi.fn());
const syncMonthStartFromCategoryTransaction = vi.hoisted(() => vi.fn());
const createClient = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/auth", () => ({ requireAuthenticatedUser }));
vi.mock("@/lib/supabase/client", () => ({ createClient }));
vi.mock("@/lib/offline/sync-queue", () => ({
  listPendingSyncItems,
  markSyncItemFailed,
  removeSyncItem,
  retryFailedSyncItems,
}));
vi.mock("@/lib/calendar", () => ({
  syncMonthStartFromCategoryTransaction,
}));
vi.mock("@/lib/wallets/transfer-service", () => ({
  executeWalletTransfer: vi.fn(),
}));

import { flushOfflineSyncQueue } from "@/lib/offline/sync-engine";

describe("offline insert idempotency", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireAuthenticatedUser.mockResolvedValue({ id: "u1" });
    retryFailedSyncItems.mockResolvedValue(undefined);
    removeSyncItem.mockResolvedValue(undefined);
    syncMonthStartFromCategoryTransaction.mockResolvedValue(undefined);
    Object.defineProperty(globalThis, "navigator", {
      value: { onLine: true },
      configurable: true,
    });
    Object.defineProperty(globalThis, "CustomEvent", {
      value: class CustomEvent {
        type: string;
        detail: unknown;
        constructor(type: string, init?: { detail?: unknown }) {
          this.type = type;
          this.detail = init?.detail;
        }
      },
      configurable: true,
    });
    Object.defineProperty(globalThis, "window", {
      value: {
        dispatchEvent: vi.fn(),
      },
      configurable: true,
    });
  });

  it("treats duplicate primary key as already synced", async () => {
    const insert = vi.fn().mockResolvedValue({
      error: { code: "23505", message: "duplicate key value violates unique constraint" },
    });
    createClient.mockReturnValue({
      from: vi.fn(() => ({ insert })),
    });
    listPendingSyncItems.mockResolvedValue([
      {
        id: "q1",
        userId: "u1",
        clientTransactionId: "local-tx-1",
        status: "pending",
        errorMessage: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        type: "insert_transaction",
        payload: {
          wallet_id: "w1",
          category_id: "c1",
          amount: 10,
          type: "expense",
          note: null,
          transaction_date: "2026-01-02",
        },
      },
    ]);

    const result = await flushOfflineSyncQueue();

    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ id: "local-tx-1", user_id: "u1", amount: 10 }),
    );
    expect(removeSyncItem).toHaveBeenCalledWith("q1");
    expect(markSyncItemFailed).not.toHaveBeenCalled();
    expect(result).toEqual({ syncedCount: 1, failedCount: 0 });
  });
});
