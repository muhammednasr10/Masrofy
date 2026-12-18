import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReadyTransactionDraft } from "@/lib/expenses/batch-draft";
import type { ExpenseTransactionCommandContext } from "@/lib/expenses/commands/context";
import type { Category, Wallet } from "@/lib/types/database";

const runCashBalanceSpendGuard = vi.hoisted(() => vi.fn());
const checkCashBalanceSpend = vi.hoisted(() => vi.fn());
const readCustodyHardBlock = vi.hoisted(() => vi.fn());
const readCashBalanceHardBlock = vi.hoisted(() => vi.fn());
const assertWalletSpendIntegrity = vi.hoisted(() => vi.fn());
const checkPersonalAvailableSpend = vi.hoisted(() => vi.fn());
const runPersonalAvailableSpendGuard = vi.hoisted(() => vi.fn());

vi.mock("@/lib/wallets/cash-balance-guard", () => ({
  checkCashBalanceSpend,
  runCashBalanceSpendGuard,
}));

vi.mock("@/lib/wallets/cash-hard-block-prefs", () => ({
  readCashBalanceHardBlock,
}));

vi.mock("@/lib/wallets/spend-integrity", () => ({
  assertWalletSpendIntegrity,
}));

vi.mock("@/lib/custody/hard-block-prefs", () => ({
  readCustodyHardBlock,
}));

vi.mock("@/lib/custody/personal-available-warning", () => ({
  checkPersonalAvailableSpend,
}));

vi.mock("@/lib/custody/run-spend-guard", () => ({
  runPersonalAvailableSpendGuard,
}));

vi.mock("@/lib/custody/funding", async () => {
  const actual = await vi.importActual<typeof import("@/lib/custody/funding")>(
    "@/lib/custody/funding",
  );
  return {
    ...actual,
    buildCustodyFundingOptions: vi.fn(() => []),
  };
});

import {
  runBatchCashSpendPreflight,
  runBatchCustodyFundingPreflight,
  runSingleExpenseSpendPreflight,
} from "@/lib/expenses/commands/spend-preflight";

function wallet(id: string, overrides: Partial<Wallet> = {}): Wallet {
  return {
    id,
    user_id: "u1",
    name: id,
    wallet_type: "cash",
    icon: "💵",
    color: "#000",
    opening_balance: 1000,
    is_default: false,
    sort_order: 1,
    parent_wallet_id: null,
    investment_id: null,
    card_kind: null,
    credit_limit: null,
    created_at: "2024-01-01",
    ...overrides,
  };
}

function category(id: string, overrides: Partial<Category> = {}): Category {
  return {
    id,
    user_id: "u1",
    name: id,
    icon: "🏷️",
    color: "#111",
    parent_category_id: null,
    flow: "expense",
    special_key: null,
    sort_order: 1,
    created_at: "2024-01-01",
    ...overrides,
  };
}

function line(overrides: Partial<ReadyTransactionDraft> = {}): ReadyTransactionDraft {
  return {
    type: "expense",
    categoryId: "food",
    amount: 50,
    note: null,
    walletId: "cash",
    ...overrides,
  };
}

function context(wallets: Wallet[]): ExpenseTransactionCommandContext {
  return {
    data: {
      currency: "EGP",
      categories: [],
      wallets,
      transactions: [],
      monthTransactions: [],
      balanceTransactions: [],
      monthStart: "2024-01-01",
      monthEnd: "2024-01-31",
    },
    walletId: wallets[0]?.id ?? "",
    categoryId: "",
    amount: "",
    type: "expense",
    note: "",
    transactionDate: "2024-01-15",
    receiptFile: null,
    editingTransactionId: null,
    categories: [],
    setSubmitting: vi.fn(),
    clearFeedback: vi.fn(),
    setError: vi.fn(),
    setMessage: vi.fn(),
    setTransactions: vi.fn(),
    setMonthTransactions: vi.fn(),
    setBalanceTransactions: vi.fn(),
    setAttachmentUrls: vi.fn(),
    persistSnapshot: vi.fn(),
    resetTransactionForm: vi.fn(),
    ingestTransaction: vi.fn(),
    router: { refresh: vi.fn() },
  };
}

describe("runBatchCashSpendPreflight", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    checkCashBalanceSpend.mockReturnValue({
      applies: true,
      exceeds: false,
      balance: 1000,
      amount: 50,
      projected: 950,
      deficit: 0,
    });
    runCashBalanceSpendGuard.mockReturnValue(true);
  });

  it("aggregates expense spend per wallet and skips custody-linked categories", () => {
    const wallets = [wallet("cash"), wallet("bank")];
    const categoryById = new Map<string, Category>([
      ["food", category("food")],
      ["custody", category("custody", { special_key: "custody", name: "أمانة" })],
    ]);

    const ok = runBatchCashSpendPreflight({
      context: context(wallets),
      categoryById,
      lines: [
        line({ walletId: "cash", amount: 40, categoryId: "food" }),
        line({ walletId: "cash", amount: 60, categoryId: "food" }),
        line({ walletId: "bank", amount: 25, categoryId: "food" }),
        line({ walletId: "cash", amount: 999, categoryId: "custody" }),
        line({ type: "income", walletId: "cash", amount: 500, categoryId: "food" }),
      ],
    });

    expect(ok).toBe(true);
    expect(checkCashBalanceSpend).toHaveBeenCalledTimes(2);
    expect(checkCashBalanceSpend).toHaveBeenCalledWith(
      expect.objectContaining({ wallet: wallets[0], amount: 100 }),
    );
    expect(checkCashBalanceSpend).toHaveBeenCalledWith(
      expect.objectContaining({ wallet: wallets[1], amount: 25 }),
    );
  });

  it("stops when the cash guard rejects a wallet overdraft", () => {
    runCashBalanceSpendGuard.mockReturnValueOnce(false);

    const ok = runBatchCashSpendPreflight({
      context: context([wallet("cash")]),
      categoryById: new Map([["food", category("food")]]),
      lines: [line({ amount: 500 })],
    });

    expect(ok).toBe(false);
    expect(runCashBalanceSpendGuard).toHaveBeenCalled();
  });
});

describe("runBatchCustodyFundingPreflight", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    readCustodyHardBlock.mockReturnValue(false);
    checkPersonalAvailableSpend.mockReturnValue({
      exceeds: false,
      actual: 1000,
      custody: 0,
      personalAvailable: 1000,
      amount: 50,
      deficit: 0,
    });
    runPersonalAvailableSpendGuard.mockReturnValue({ proceed: true, funding: [] });
  });

  it("checks unfunded expense lines against personal available", async () => {
    checkPersonalAvailableSpend.mockReturnValue({
      exceeds: true,
      actual: 1000,
      custody: 800,
      personalAvailable: 200,
      amount: 500,
      deficit: 300,
    });
    runPersonalAvailableSpendGuard.mockReturnValue({ proceed: false, funding: [] });

    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockResolvedValue({ data: [] }),
      })),
    };

    const ok = await runBatchCustodyFundingPreflight({
      supabase: supabase as never,
      context: context([wallet("cash")]),
      categoryById: new Map([["food", category("food")]]),
      lines: [line({ amount: 500, custodyFunding: undefined })],
    });

    expect(ok).toBe(false);
    expect(checkPersonalAvailableSpend).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 500 }),
    );
    expect(runPersonalAvailableSpendGuard).toHaveBeenCalled();
  });

  it("hard-blocks unfunded overspend without prompting for funding options", async () => {
    readCustodyHardBlock.mockReturnValue(true);
    checkPersonalAvailableSpend.mockReturnValue({
      exceeds: true,
      actual: 1000,
      custody: 800,
      personalAvailable: 200,
      amount: 500,
      deficit: 300,
    });

    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockResolvedValue({ data: [] }),
      })),
    };
    const ctx = context([wallet("cash")]);

    const ok = await runBatchCustodyFundingPreflight({
      supabase: supabase as never,
      context: ctx,
      categoryById: new Map([["food", category("food")]]),
      lines: [line({ amount: 500 })],
    });

    expect(ok).toBe(false);
    expect(ctx.setError).toHaveBeenCalledWith(
      expect.stringMatching(/^expenses\.errPersonalHardBlock\|/),
    );
  });
});

describe("runSingleExpenseSpendPreflight", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    runCashBalanceSpendGuard.mockReturnValue(true);
    checkCashBalanceSpend.mockReturnValue({
      applies: true,
      exceeds: false,
      balance: 1000,
      amount: 50,
      projected: 950,
      deficit: 0,
    });
    checkPersonalAvailableSpend.mockReturnValue({
      exceeds: false,
      actual: 1000,
      custody: 0,
      personalAvailable: 1000,
      amount: 50,
      deficit: 0,
    });
    readCustodyHardBlock.mockReturnValue(false);
    readCashBalanceHardBlock.mockReturnValue(false);
    assertWalletSpendIntegrity.mockResolvedValue({ ok: true });
    runPersonalAvailableSpendGuard.mockReturnValue({ proceed: true, funding: [] });
  });

  it("returns the hard-block expense key when funding remains short", async () => {
    checkPersonalAvailableSpend.mockReturnValue({
      exceeds: true,
      actual: 1000,
      custody: 800,
      personalAvailable: 200,
      amount: 500,
      deficit: 300,
    });
    readCustodyHardBlock.mockReturnValue(true);

    const supabase = {
      from: vi.fn((table: string) => {
        if (table === "custody_wallet_balances") {
          return {
            select: vi.fn().mockResolvedValue({ data: [] }),
          };
        }
        return {
          select: vi.fn().mockResolvedValue({ data: [] }),
        };
      }),
    };

    const ctx = context([wallet("cash")]);
    const result = await runSingleExpenseSpendPreflight({
      supabase: supabase as never,
      context: ctx,
      wallet: wallet("cash"),
      amount: 500,
      cashSpendAmount: 200,
      // Already funded some custody, but personal share still exceeds available.
      initialFunding: [{ custodyId: "c1", amount: 100 }],
    });

    expect(result.proceed).toBe(false);
    expect(ctx.setError).toHaveBeenCalledWith(
      expect.stringMatching(/^expenses\.errPersonalHardBlock\|/),
    );
  });

  it("defers empty-funding hard blocks to the personal spend guard", async () => {
    checkPersonalAvailableSpend.mockReturnValue({
      exceeds: true,
      actual: 1000,
      custody: 800,
      personalAvailable: 200,
      amount: 500,
      deficit: 300,
    });
    runPersonalAvailableSpendGuard.mockReturnValue({ proceed: false, funding: [] });

    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockResolvedValue({ data: [] }),
      })),
    };
    const ctx = context([wallet("cash")]);
    const result = await runSingleExpenseSpendPreflight({
      supabase: supabase as never,
      context: ctx,
      wallet: wallet("cash"),
      amount: 500,
      cashSpendAmount: 500,
      initialFunding: [],
    });

    expect(result.proceed).toBe(false);
    expect(runPersonalAvailableSpendGuard).toHaveBeenCalled();
    expect(ctx.setError).not.toHaveBeenCalled();
  });

  it("aborts when cash balance guard rejects", async () => {
    runCashBalanceSpendGuard.mockReturnValue(false);
    const supabase = {
      from: vi.fn(() => ({
        select: vi.fn().mockResolvedValue({ data: [] }),
      })),
    };
    const ctx = context([wallet("cash")]);

    const result = await runSingleExpenseSpendPreflight({
      supabase: supabase as never,
      context: ctx,
      wallet: wallet("cash"),
      amount: 50,
      cashSpendAmount: 50,
      initialFunding: [],
    });

    expect(result.proceed).toBe(false);
    expect(supabase.from).not.toHaveBeenCalled();
  });
});
