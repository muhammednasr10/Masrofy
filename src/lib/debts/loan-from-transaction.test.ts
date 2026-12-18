import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAuthenticatedUser = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/auth", () => ({
  requireAuthenticatedUser,
}));

import { applyLoanCategoryTransaction } from "@/lib/debts/loan-from-transaction";

function loanCategory() {
  return { id: "loan", name: "سلفة", special_key: "loan" as const };
}

function repayCategory() {
  return { id: "repay", name: "رد السلفة", special_key: "loan_repay" as const };
}

describe("applyLoanCategoryTransaction repay", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireAuthenticatedUser.mockResolvedValue({ id: "u1" });
  });

  it("rejects repayment above remaining instead of truncating", async () => {
    const inserts: unknown[] = [];
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === "debts") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  eq: vi.fn().mockReturnValue({
                    order: vi.fn().mockResolvedValue({
                      data: [
                        {
                          id: "d1",
                          principal: 100,
                          direction: "owed_to_me",
                          name: "أحمد",
                          wallet_id: "w1",
                        },
                      ],
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        }

        if (table === "debt_payments") {
          return {
            select: vi.fn((cols: string) => {
              if (cols === "amount") {
                return {
                  eq: vi.fn().mockResolvedValue({ data: [{ amount: 40 }], error: null }),
                };
              }
              return {
                eq: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue({ data: [], error: null }),
                }),
              };
            }),
            insert: vi.fn((row: unknown) => {
              inserts.push(row);
              return Promise.resolve({ error: null });
            }),
          };
        }

        throw new Error(`unexpected table ${table}`);
      }),
    };

    await expect(
      applyLoanCategoryTransaction(supabase as never, {
        category: repayCategory(),
        type: "income",
        amount: 100,
        partyName: "أحمد",
        walletId: "w1",
        transactionDate: "2026-03-01",
        transactionId: "t1",
      }),
    ).rejects.toThrow(/debts\.errRepayExceedsRemaining\|60/);

    expect(inserts).toHaveLength(0);
  });

  it("links an exact remaining repayment", async () => {
    const inserts: unknown[] = [];
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === "debts") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  eq: vi.fn().mockReturnValue({
                    order: vi.fn().mockResolvedValue({
                      data: [
                        {
                          id: "d1",
                          principal: 100,
                          direction: "owed_to_me",
                          name: "أحمد",
                          wallet_id: "w1",
                        },
                      ],
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        }

        if (table === "debt_payments") {
          return {
            select: vi.fn((cols: string) => {
              if (cols === "amount") {
                return {
                  eq: vi.fn().mockResolvedValue({ data: [{ amount: 40 }], error: null }),
                };
              }
              return {
                eq: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue({ data: [], error: null }),
                }),
              };
            }),
            insert: vi.fn((row: unknown) => {
              inserts.push(row);
              return Promise.resolve({ error: null });
            }),
          };
        }

        throw new Error(`unexpected table ${table}`);
      }),
    };

    await applyLoanCategoryTransaction(supabase as never, {
      category: repayCategory(),
      type: "income",
      amount: 60,
      partyName: "أحمد",
      walletId: "w1",
      transactionDate: "2026-03-01",
      transactionId: "t1",
    });

    expect(inserts).toEqual([
      expect.objectContaining({
        debt_id: "d1",
        transaction_id: "t1",
        amount: 60,
      }),
    ]);
  });

  it("creates a new loan debt when none is open", async () => {
    const supabase = {
      from: vi.fn((table: string) => {
        if (table === "debts") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  eq: vi.fn().mockReturnValue({
                    order: vi.fn().mockResolvedValue({ data: [], error: null }),
                  }),
                }),
              }),
            }),
            insert: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                single: vi.fn().mockResolvedValue({ data: { id: "d-new" }, error: null }),
              }),
            }),
          };
        }

        if (table === "debt_payments") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({ data: [], error: null }),
            }),
          };
        }

        throw new Error(`unexpected table ${table}`);
      }),
    };

    await expect(
      applyLoanCategoryTransaction(supabase as never, {
        category: loanCategory(),
        type: "expense",
        amount: 250,
        partyName: "سارة",
        walletId: "w1",
        transactionDate: "2026-03-01",
        transactionId: "t2",
      }),
    ).resolves.toBe("d-new");
  });
});
