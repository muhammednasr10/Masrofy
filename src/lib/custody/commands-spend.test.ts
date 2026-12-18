import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAuthenticatedUser = vi.hoisted(() => vi.fn());
const loadCustodyAllocations = vi.hoisted(() => vi.fn());
const upsertCustodyAllocation = vi.hoisted(() => vi.fn());
const insertCustodyMovement = vi.hoisted(() => vi.fn());
const syncCustodyStatus = vi.hoisted(() => vi.fn());
const getCustodyWalletRemaining = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/auth", () => ({ requireAuthenticatedUser }));
vi.mock("@/lib/custody/balance", () => ({ getCustodyWalletRemaining }));
vi.mock("@/lib/custody/commands-shared", () => ({
  custodyCommandTodayKey: () => "2024-01-15",
  loadCustodyAllocations,
  upsertCustodyAllocation,
  insertCustodyMovement,
  syncCustodyStatus,
}));

import { spendCustodyTowardExpense } from "@/lib/custody/commands-spend";

describe("spendCustodyTowardExpense", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireAuthenticatedUser.mockResolvedValue({ id: "u1" });
    insertCustodyMovement.mockResolvedValue(undefined);
    syncCustodyStatus.mockResolvedValue(undefined);
  });

  it("uses the atomic decrement RPC when available", async () => {
    const rpc = vi.fn().mockResolvedValue({ error: null });
    const supabase = { rpc } as never;

    await spendCustodyTowardExpense(supabase, {
      expenseTransactionId: "tx1",
      walletId: "w1",
      movementDate: "2024-01-15",
      lines: [{ custodyId: "c1", amount: 40 }],
    });

    expect(rpc).toHaveBeenCalledWith("decrement_custody_wallet_balance", {
      p_custody_id: "c1",
      p_wallet_id: "w1",
      p_amount: 40,
    });
    expect(upsertCustodyAllocation).not.toHaveBeenCalled();
    expect(insertCustodyMovement).toHaveBeenCalled();
  });

  it("falls back to read-check-write when the RPC is missing", async () => {
    const rpc = vi.fn().mockResolvedValue({
      error: { code: "PGRST202", message: "Could not find the function" },
    });
    getCustodyWalletRemaining.mockReturnValue(100);
    loadCustodyAllocations.mockResolvedValue([]);
    upsertCustodyAllocation.mockResolvedValue(undefined);
    const supabase = { rpc } as never;

    await spendCustodyTowardExpense(supabase, {
      expenseTransactionId: "tx1",
      walletId: "w1",
      movementDate: "2024-01-15",
      lines: [{ custodyId: "c1", amount: 40 }],
    });

    expect(upsertCustodyAllocation).toHaveBeenCalledWith(
      supabase,
      "u1",
      "c1",
      "w1",
      60,
    );
  });

  it("maps hard overdraw from the RPC to a custody key", async () => {
    const rpc = vi.fn().mockResolvedValue({
      error: { message: "custody_decrement_exceeds_remaining" },
    });
    const supabase = { rpc } as never;

    await expect(
      spendCustodyTowardExpense(supabase, {
        expenseTransactionId: "tx1",
        walletId: "w1",
        movementDate: "2024-01-15",
        lines: [{ custodyId: "c1", amount: 40 }],
      }),
    ).rejects.toThrow("custody.errFundingExceedsRemaining");
  });
});
