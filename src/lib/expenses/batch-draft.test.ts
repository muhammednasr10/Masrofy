import { describe, expect, it } from "vitest";
import {
  parseTransactionDrafts,
  summarizeDraftTotals,
  type TransactionDraftLine,
} from "@/lib/expenses/batch-draft";

function line(overrides: Partial<TransactionDraftLine> = {}): TransactionDraftLine {
  return {
    id: "line-1",
    type: "expense",
    categoryId: "food",
    amount: "50",
    note: "",
    ...overrides,
  };
}

describe("parseTransactionDrafts", () => {
  it("keeps filled lines and skips a trailing empty row", () => {
    const parsed = parseTransactionDrafts([
      line({ id: "a", amount: "20" }),
      line({ id: "b", type: "income", categoryId: "", amount: "100", note: "راتب" }),
      line({ id: "c", categoryId: "", amount: "", note: "" }),
    ]);

    expect(parsed.error).toBeNull();
    expect(parsed.lines).toEqual([
      { type: "expense", categoryId: "food", amount: 20, note: null, walletId: null, transactionDate: null },
      { type: "income", categoryId: null, amount: 100, note: "راتب", walletId: null, transactionDate: null },
    ]);
  });

  it("asks for a category on every expense line", () => {
    const parsed = parseTransactionDrafts([line({ id: "missing-cat", categoryId: "", amount: "15" })]);
    expect(parsed.error).toBe("expenses.errBatchCategoryRequired");
    expect(parsed.errorLineId).toBe("missing-cat");
    expect(parsed.errorField).toBe("category");
  });

  it("points at the line missing an amount", () => {
    const parsed = parseTransactionDrafts([
      line({ id: "ok", amount: "20" }),
      line({ id: "empty-amount", amount: "", note: "دواء" }),
    ]);
    expect(parsed.error).toBe("expenses.errBatchAmountPositive");
    expect(parsed.errorLineId).toBe("empty-amount");
    expect(parsed.errorField).toBe("amount");
  });

  it("requires a party when the category is a loan type", () => {
    expect(
      parseTransactionDrafts([line({ categoryId: "loan-1", amount: "100", note: "" })], [
        { id: "loan-1", name: "سلفة", special_key: "loan" },
      ]).error,
    ).toBe("expenses.errBatchLoanParty");
  });

  it("blocks saving rows marked for amount review", () => {
    expect(
      parseTransactionDrafts([
        line({ id: "ok", amount: "40" }),
        line({ id: "bad", amount: "", amountNeedsReview: true, categoryName: "طعام" }),
      ]).error,
    ).toBe("expenses.errBatchAmountReview");
  });

  it("skips excluded rows", () => {
    const parsed = parseTransactionDrafts([
      line({ id: "a", amount: "20" }),
      line({ id: "b", amount: "99", excluded: true }),
    ]);
    expect(parsed.error).toBeNull();
    expect(parsed.lines).toHaveLength(1);
    expect(parsed.lines[0].amount).toBe(20);
  });
});

describe("summarizeDraftTotals", () => {
  it("keeps income and expense totals separate", () => {
    const summary = summarizeDraftTotals([
      line({ id: "1", type: "expense", amount: "30" }),
      line({ id: "2", type: "income", amount: "100", categoryId: "" }),
      line({ id: "3", type: "expense", amount: "", amountNeedsReview: true }),
    ]);

    expect(summary.expenseTotal).toBe(30);
    expect(summary.incomeTotal).toBe(100);
    expect(summary.expenseCount).toBe(1);
    expect(summary.incomeCount).toBe(1);
    expect(summary.incompleteCount).toBe(1);
  });
});
