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
    expect(parseTransactionDrafts([line({ categoryId: "", amount: "15" })]).error).toBe(
      "اختَر فئة لكل مصروف.",
    );
  });

  it("requires a party when the category is a loan type", () => {
    expect(
      parseTransactionDrafts([line({ categoryId: "loan-1", amount: "100", note: "" })], [
        { id: "loan-1", name: "سلفة", special_key: "loan" },
      ]).error,
    ).toBe("اختَر أو اكتب الجهة لفئة السلفة.");
  });

  it("blocks saving rows marked for amount review", () => {
    expect(
      parseTransactionDrafts([
        line({ id: "ok", amount: "40" }),
        line({ id: "bad", amount: "", amountNeedsReview: true, categoryName: "طعام" }),
      ]).error,
    ).toBe("في مبالغ محتاجة مراجعة قبل الحفظ.");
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
