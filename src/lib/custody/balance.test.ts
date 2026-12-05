import { describe, expect, it } from "vitest";
import {
  exceedsPersonalAvailable,
  getCustodyRemaining,
  getWalletCustodyTotal,
  getWalletPersonalAvailable,
  withUpdatedAllocation,
} from "@/lib/custody/balance";
import {
  checkPersonalAvailableSpend,
} from "@/lib/custody/personal-available-warning";
import { summarizeTransactions } from "@/lib/utils/summary";
import {
  calculateWalletBalance,
  getWalletPersonalAvailableBalance,
} from "@/lib/wallets/balance";
import { summarizePortfolioWealth } from "@/lib/wallets/reconciliation";
import { makeTransaction, makeWallet } from "@/test/factories";

describe("wallet custody balances", () => {
  it("bank 15000 with 5000 custody → personal 10000; portfolio does not double-count", () => {
    const bank = makeWallet({
      id: "bank",
      name: "Bank",
      wallet_type: "bank",
      opening_balance: 15000,
    });
    const allocations = [
      { custody_id: "c1", wallet_id: "bank", amount_remaining: 5000 },
    ];

    const actual = calculateWalletBalance(bank, [], [], "2026-12-31");
    const custody = getWalletCustodyTotal(bank.id, allocations);
    const personal = getWalletPersonalAvailable(actual, custody);

    expect(actual).toBe(15000);
    expect(custody).toBe(5000);
    expect(personal).toBe(10000);

    const portfolio = summarizePortfolioWealth([bank], [], [], allocations);
    expect(portfolio.liquidTotal).toBe(15000);
    expect(portfolio.custodyTotal).toBe(5000);
    expect(portfolio.personalAvailable).toBe(10000);
    expect(portfolio.assetTotal).toBe(15000);
  });

  it("allocate from existing: balance unchanged, personal drops", () => {
    const cash = makeWallet({ id: "cash", opening_balance: 8000 });
    const before = calculateWalletBalance(cash, [], [], "2026-12-31");
    const allocations = withUpdatedAllocation([], "c-friend", "cash", 3000);
    const after = calculateWalletBalance(cash, [], [], "2026-12-31");
    const personal = getWalletPersonalAvailableBalance(cash, [], allocations, [], "2026-12-31");

    expect(before).toBe(8000);
    expect(after).toBe(8000);
    expect(getWalletCustodyTotal("cash", allocations)).toBe(3000);
    expect(personal).toBe(5000);
  });

  it("receive new: balance and custody up", () => {
    const bank = makeWallet({ id: "bank", opening_balance: 10000 });
    const receiveTx = makeTransaction({
      id: "custody-in",
      wallet_id: "bank",
      type: "custody",
      transfer_role: "in",
      amount: 2000,
      category_id: null,
      transaction_date: "2026-06-01",
    });
    const allocations = [
      { custody_id: "c2", wallet_id: "bank", amount_remaining: 2000 },
    ];

    expect(calculateWalletBalance(bank, [receiveTx], [], "2026-12-31")).toBe(12000);
    expect(getWalletCustodyTotal("bank", allocations)).toBe(2000);
    expect(
      getWalletPersonalAvailableBalance(bank, [receiveTx], allocations, [], "2026-12-31"),
    ).toBe(10000);
  });

  it("partial then full return closes remaining to zero", () => {
    let allocations = [
      { custody_id: "c3", wallet_id: "bank", amount_remaining: 5000 },
    ];

    allocations = withUpdatedAllocation(allocations, "c3", "bank", 2000);
    expect(getCustodyRemaining("c3", allocations)).toBe(2000);

    allocations = withUpdatedAllocation(allocations, "c3", "bank", 0);
    expect(getCustodyRemaining("c3", allocations)).toBe(0);
    expect(allocations.find((row) => row.custody_id === "c3")).toBeUndefined();
  });

  it("transfer bank→cash moves actual+custody together", () => {
    const bank = makeWallet({ id: "bank", opening_balance: 15000 });
    const cash = makeWallet({ id: "cash", opening_balance: 1000 });
    const txs = [
      makeTransaction({
        id: "out",
        wallet_id: "bank",
        type: "custody",
        transfer_role: "out",
        amount: 5000,
        category_id: null,
        transaction_date: "2026-06-01",
      }),
      makeTransaction({
        id: "in",
        wallet_id: "cash",
        type: "custody",
        transfer_role: "in",
        amount: 5000,
        category_id: null,
        transaction_date: "2026-06-01",
      }),
    ];
    const allocations = [
      { custody_id: "c4", wallet_id: "cash", amount_remaining: 5000 },
    ];

    expect(calculateWalletBalance(bank, txs, [], "2026-12-31")).toBe(10000);
    expect(calculateWalletBalance(cash, txs, [], "2026-12-31")).toBe(6000);
    expect(getWalletCustodyTotal("bank", allocations)).toBe(0);
    expect(getWalletCustodyTotal("cash", allocations)).toBe(5000);

    const portfolio = summarizePortfolioWealth([bank, cash], txs, [], allocations);
    expect(portfolio.liquidTotal).toBe(16000);
    expect(portfolio.custodyTotal).toBe(5000);
    expect(portfolio.personalAvailable).toBe(11000);
  });

  it("custody txs are excluded from income/expense/budget summaries", () => {
    const summary = summarizeTransactions([
      makeTransaction({ type: "income", amount: 1000 }),
      makeTransaction({ id: "e1", type: "expense", amount: 200 }),
      makeTransaction({
        id: "c-in",
        type: "custody",
        transfer_role: "in",
        amount: 5000,
        category_id: null,
      }),
      makeTransaction({
        id: "c-out",
        type: "custody",
        transfer_role: "out",
        amount: 1000,
        category_id: null,
      }),
      makeTransaction({
        id: "t1",
        type: "transfer",
        transfer_role: "out",
        amount: 50,
        category_id: null,
      }),
    ]);

    expect(summary.totalIncome).toBe(1000);
    expect(summary.totalExpenses).toBe(200);
    expect(summary.balance).toBe(800);
  });

  it("personal available warning logic detects deficit without auto-reducing custody", () => {
    const bank = makeWallet({ id: "bank", opening_balance: 15000 });
    const allocations = [
      { custody_id: "c5", wallet_id: "bank", amount_remaining: 5000 },
    ];

    const ok = checkPersonalAvailableSpend({
      wallet: bank,
      transactions: [],
      allocations,
      amount: 9000,
    });
    expect(ok.exceeds).toBe(false);
    expect(ok.personalAvailable).toBe(10000);

    const over = checkPersonalAvailableSpend({
      wallet: bank,
      transactions: [],
      allocations,
      amount: 12000,
    });
    expect(over.exceeds).toBe(true);
    expect(over.deficit).toBe(2000);
    expect(exceedsPersonalAvailable(12000, 10000)).toBe(true);
    // Custody rights stay untouched by the warning helper.
    expect(getWalletCustodyTotal("bank", allocations)).toBe(5000);
  });
});
