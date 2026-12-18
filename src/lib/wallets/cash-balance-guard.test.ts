import { describe, expect, it } from "vitest";
import {
  checkCashBalanceSpend,
  decideCashBalanceSpend,
} from "@/lib/wallets/cash-balance-guard";
import { makeWallet } from "@/test/factories";

describe("cash balance spend guard", () => {
  it("flags when spend would push cash balance negative", () => {
    const wallet = makeWallet({ id: "cash", opening_balance: 100 });
    const check = checkCashBalanceSpend({
      wallet,
      transactions: [],
      amount: 150,
    });
    expect(check.applies).toBe(true);
    expect(check.exceeds).toBe(true);
    expect(check.balance).toBe(100);
    expect(check.projected).toBe(-50);
    expect(check.deficit).toBe(50);
  });

  it("ignores credit wallets", () => {
    const wallet = makeWallet({
      id: "credit",
      opening_balance: 0,
      card_kind: "credit",
      credit_limit: 5000,
    });
    const check = checkCashBalanceSpend({
      wallet,
      transactions: [],
      amount: 200,
    });
    expect(check.applies).toBe(false);
    expect(check.exceeds).toBe(false);
  });

  it("blocks when hard block is on", () => {
    const decision = decideCashBalanceSpend({
      check: {
        applies: true,
        exceeds: true,
        balance: 100,
        amount: 150,
        projected: -50,
        deficit: 50,
      },
      hardBlock: true,
      formatAmount: (value) => String(value),
      locale: "ar",
    });
    expect(decision.action).toBe("block");
  });

  it("offers confirm choices when soft", () => {
    const decision = decideCashBalanceSpend({
      check: {
        applies: true,
        exceeds: true,
        balance: 100,
        amount: 150,
        projected: -50,
        deficit: 50,
      },
      hardBlock: false,
      formatAmount: (value) => String(value),
      locale: "ar",
    });
    expect(decision.action).toBe("confirm");
    if (decision.action === "confirm") {
      expect(decision.confirm).toContain("موافق");
      expect(decision.warning).toContain("100");
    }
  });

  it("localizes cash guard copy in English", () => {
    const decision = decideCashBalanceSpend({
      check: {
        applies: true,
        exceeds: true,
        balance: 100,
        amount: 150,
        projected: -50,
        deficit: 50,
      },
      hardBlock: true,
      formatAmount: (value) => String(value),
      locale: "en",
    });
    expect(decision.action).toBe("block");
    if (decision.action === "block") {
      expect(decision.message).toMatch(/hard-block/i);
    }
  });
});
