import { describe, expect, it, vi } from "vitest";
import {
  assertWalletSpendIntegrity,
  classifySpendIntegrityError,
  spendIntegrityErrorKey,
} from "@/lib/wallets/spend-integrity";

describe("spend integrity helpers", () => {
  it("classifies server exception messages", () => {
    expect(classifySpendIntegrityError("cash_overdraft_hard_block")).toBe(
      "cash_overdraft_hard_block",
    );
    expect(classifySpendIntegrityError("ERROR: personal_available_hard_block")).toBe(
      "personal_available_hard_block",
    );
    expect(classifySpendIntegrityError("random")).toBeNull();
  });

  it("maps violations to expense keys", () => {
    expect(spendIntegrityErrorKey("cash_overdraft_hard_block")).toBe(
      "expenses.errCashHardBlock",
    );
    expect(spendIntegrityErrorKey("personal_available_hard_block")).toBe(
      "expenses.errPersonalHardBlockServer",
    );
  });
});

describe("assertWalletSpendIntegrity", () => {
  it("returns ok when the RPC succeeds", async () => {
    const rpc = vi.fn(async () => ({ error: null }));
    const result = await assertWalletSpendIntegrity(
      { rpc } as never,
      { walletId: "w1", cashAmount: 50 },
    );

    expect(result).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith("assert_wallet_spend_integrity", {
      p_wallet_id: "w1",
      p_cash_amount: 50,
      p_personal_share: null,
    });
  });

  it("no-ops when the RPC is missing (pre-059)", async () => {
    const rpc = vi.fn(async () => ({
      error: { code: "PGRST202", message: "Could not find the function assert_wallet_spend_integrity" },
    }));

    await expect(
      assertWalletSpendIntegrity({ rpc } as never, {
        walletId: "w1",
        cashAmount: 10,
        personalShare: 4,
      }),
    ).resolves.toEqual({ ok: true });
  });

  it("maps cash hard-block RPC errors to the expense key", async () => {
    const rpc = vi.fn(async () => ({
      error: { message: "cash_overdraft_hard_block" },
    }));

    await expect(
      assertWalletSpendIntegrity({ rpc } as never, {
        walletId: "w1",
        cashAmount: 999,
      }),
    ).resolves.toEqual({ ok: false, key: "expenses.errCashHardBlock" });
  });

  it("maps personal hard-block RPC errors to the expense key", async () => {
    const rpc = vi.fn(async () => ({
      error: { message: "ERROR: personal_available_hard_block" },
    }));

    await expect(
      assertWalletSpendIntegrity({ rpc } as never, {
        walletId: "w1",
        cashAmount: 20,
        personalShare: 20,
      }),
    ).resolves.toEqual({ ok: false, key: "expenses.errPersonalHardBlockServer" });
  });
});
